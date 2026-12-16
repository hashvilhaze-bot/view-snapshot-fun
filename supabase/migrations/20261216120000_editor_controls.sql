begin;
-- The library trash is reversible. It does not invalidate URLs used by live pages or old revisions.
alter table site_content_private.media_assets add column if not exists trashed_at timestamptz;
create or replace function public.editor_media(action text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a site_content_private.media_assets; k text:=args->>'path'; m jsonb:=args->'meta'; needle text:=left(coalesce(args->>'search',''),150); access_record jsonb:=public.cms_access();
begin
 if access_record is null then raise exception 'Access denied' using errcode='42501'; end if;
 if action='list' then
 return (select coalesce(jsonb_agg(to_jsonb(q) order by q.updated desc,q.path),'[]') from
 (select * from site_content_private.media_assets where (trashed_at is not null)=coalesce((args->>'trash')::boolean,false) and
 (coalesce(args->>'use','file')='file' or split_part(mime,'/',1)=args->>'use') and
 (needle='' or position(lower(needle) in lower(name||' '||coalesce(meta->>'title','')||' '||coalesce(meta->>'alt','')))>0)
 order by updated desc,path limit 36 offset greatest(0,coalesce((args->>'offset')::int,0))) q);end if;
 if action in ('trash','restore') then
 if coalesce(access_record->>'role','') not in ('admin','site_editor') then raise exception 'Access denied' using errcode='42501';end if;
 update site_content_private.media_assets set trashed_at=case when action='trash' then now() end,revision=revision+1,updated=now()
 where path=k and revision=(args->>'revision')::int and (trashed_at is null)=(action='trash') returning * into a;
 if not found then raise exception 'Version conflict' using errcode='40001';end if;
 insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'media_'||action,k,a.name);
 elsif action='register' then
 insert into site_content_private.media_assets(path,name,mime,bytes,meta) values(k,left(args->>'name',200),left(args->>'mime',160),(args->>'bytes')::int,'{}') on conflict(path) do nothing;
 elsif action='update' then
 if jsonb_typeof(m) is distinct from 'object' or octet_length(m::text)>12000 then raise exception 'Invalid metadata' using errcode='22023';end if;
 update site_content_private.media_assets set meta=m, revision=revision+1,updated=now() where path=k and revision=(args->>'revision')::int and trashed_at is null returning * into a;
 if not found then raise exception 'Version conflict' using errcode='40001';end if;
 insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'media_metadata',k,a.name);
 elsif action<>'get' then raise exception 'Unknown action' using errcode='22023'; end if;
 select * into a from site_content_private.media_assets where path=k;
 return case when a.path is null then null else to_jsonb(a) end;
end;$$;
-- Manual records never pass through the public intake, mail notification or webhook queues.
create or replace trigger require_email before insert on site_content_private.leads for each row when (new.form <> 'manual') execute function site_content_private.require_lead_email();
drop trigger if exists prepare_form_mail on site_content_private.leads;
create constraint trigger prepare_form_mail after insert on site_content_private.leads deferrable initially deferred for each row when (new.form <> 'manual') execute function site_content_private.prepare_form_mail();
create or replace function public.cms_manual_lead(ticket uuid, fields jsonb) returns void language plpgsql security definer set search_path='' as $$
declare actor text:=site_content_private.google_email(); person text:=trim(fields->>'name'); phone text:=trim(fields->>'phone'); mail text:=trim(fields->>'email');
 source_name text:=fields->>'channel'; handler text:=nullif(fields->>'assignee',''); phase text:=fields->>'status'; memo text:=trim(fields->>'note'); details jsonb;
begin
 if (public.cms_access()->>'crm')::boolean is not true or actor is null then raise exception 'Access denied' using errcode='42501';end if;
 if ticket is null or length(coalesce(person,'')) not between 1 and 160 or site_content_private.valid_lead_phone(phone) is not true
 or (coalesce(mail,'')<>'' and not site_content_private.mail_address(mail))
 or coalesce(source_name,'') not in ('וואטסאפ','טלפון','המלצה','אחר') or length(memo)>4000
 or coalesce(phase,'') not in ('new','working','offered','won','irrelevant')
 or (handler is not null and not exists(select from site_content_private.team_members where email=handler and crm and state='active'))
 then raise exception 'Invalid lead' using errcode='22023';end if;
 details:=jsonb_build_object('name',person,'phone',phone,'email',coalesce(mail,''),'source','manual','note',coalesce(memo,''));
 insert into site_content_private.leads(id,form,origin_page,channel,payload,delivery,status,assignee,follow_up)
 values(ticket,'manual','פנייה ידנית',source_name,details,'manual',phase,handler,nullif(fields->>'follow_up','')::date) on conflict(id) do nothing;
 if not found then
 if exists(select from site_content_private.leads where id=ticket and form='manual' and payload=details and channel=source_name) then return;end if;
 raise exception 'Version conflict' using errcode='40001';end if;
 insert into site_content_private.change_log(actor,action,target,detail) values(actor,'manual_lead',ticket::text,source_name);
end;$$;
revoke all on function public.cms_manual_lead(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.cms_manual_lead(uuid,jsonb) to authenticated;

create or replace function site_content_private.valid_editorial_doc(d jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare clean jsonb:='[]'; bs jsonb; s jsonb; b jsonb; k text; keys text[]; media_url text; rel jsonb:=d#>'{presentation,related}';
begin
 if jsonb_typeof(d->'sections') is distinct from 'array' then return false; end if;
 if d ? 'postKind' and coalesce(d->>'postKind','') not in ('trek','article','experience','destination','page') then return false; end if;
 if rel is not null and (jsonb_typeof(rel)<>'array' or jsonb_array_length(rel)>40 or exists(select from jsonb_array_elements(rel) x where jsonb_typeof(x)<>'string' or x#>>'{}' !~ '^/([a-z0-9-]+/)*[a-z0-9-]*$' or length(x#>>'{}')>240)) then return false; end if;
 for b in select value from jsonb_array_elements(coalesce(d#>'{presentation,gallery}','[]')) union all select d#>'{presentation,cover}' loop
   if b ? 'size' and coalesce(b->>'size','') not in ('small','medium','full') then return false; end if;
 end loop;
 for s in select value from jsonb_array_elements(d->'sections') loop
  bs:='[]';
  for b in select value from jsonb_array_elements(s->'blocks') loop
   if jsonb_typeof(b)='object' and b ? 'type' then
    k:=b->>'type';
    keys:=case k when 'image' then array['type','src','alt','caption','size'] when 'video' then array['type','src','title','transcript','size'] when 'quote' then array['type','text','credit'] when 'button' then array['type','href','label'] end;
    if k='video' and b ? 'ratio' then
      if coalesce(b->>'ratio','') not in ('auto','16/9','9/16','4/3','1/1','21/9') then return false;end if;
      keys:=array_append(keys,'ratio');
    end if;
    if keys is null or not(b ?& keys) or b-keys<>'{}' or exists(select from jsonb_each(b) f where jsonb_typeof(f.value)<>'string' or length(f.value#>>'{}')>case f.key when 'transcript' then 15000 when 'text' then 5000 when 'src' then 1800 when 'href' then 1800 else 600 end) then return false; end if;
    if k in ('image','video') and b->>'size' not in ('small','medium','full') then return false; end if;
    media_url:=coalesce(b->>'src',b->>'href','');
    if media_url<>'' and (media_url ~ '[[:space:][:cntrl:]\\]' or not(media_url ~* '^(https://[^/@?#]+([/?#]|$)|/($|[^/]))' or (k='button' and media_url ~ '^(#[a-zA-Z0-9_-]+|mailto:[^<>[:space:]]+|tel:\+?[0-9()-]+)$'))) then return false; end if;
    bs:=bs||'[""]'::jsonb;
   else bs:=bs||jsonb_build_array(b); end if;
  end loop;
  clean:=clean||jsonb_build_array(jsonb_set(s,'{blocks}',bs));
 end loop;
 return site_content_private.valid_library_doc(jsonb_set(d,'{sections}',clean));
end $$;


-- The list and CSV both use this function before pagination. Apply the same
-- time window, active-folder rule and legacy attribution as the report.
create or replace function site_content_private.filtered_leads(opts jsonb)
returns setof site_content_private.leads
language sql stable set search_path = '' as $$
  select l.*
  from site_content_private.leads l
  cross join lateral (
    select coalesce(l.attribution->>'form_page',
      case when l.form = 'quote' then '/quote'
           when l.payload->>'source' = 'contact-page' then '/contact' end, '') as form_page
  ) p
  where (l.archived_at is not null) = coalesce((opts->>'trash')::boolean, false)
    and (coalesce(opts->>'status', '') = '' or l.status = opts->>'status')
    and (coalesce(opts->>'form', '') = '' or l.form = opts->>'form')
    and (coalesce(opts->>'assignee', '') = '' or coalesce(l.assignee, 'unassigned') = opts->>'assignee')
    and (coalesce(opts->>'channel', '') = '' or l.channel = opts->>'channel')
    and (coalesce(opts->>'origin_page', '') = '' or l.origin_page = opts->>'origin_page')
    and (not coalesce((opts->>'due')::boolean, false)
      or (l.follow_up <= (now() at time zone 'Asia/Jerusalem')::date and l.status not in ('won','irrelevant')))
    and (not (opts ? 'report_by') or (
      l.archived_at is null
      and l.created_at >= now() - make_interval(days => (opts->>'days')::integer)
      and (case opts->>'report_by'
        when 'channel' then l.channel
        when 'origin_page' then l.origin_page
        when 'form_page' then p.form_page
        when 'campaign' then coalesce(l.attribution->'campaign'->>'utm_campaign', '')
        when 'form' then case
          when l.form = 'quote' then 'quote'
          when l.form = 'manual' then 'manual'
          when l.form <> 'contact' then 'unknown'
          when p.form_page = '/' then 'home'
          when rtrim(p.form_page, '/') = '/contact' then 'contact'
          when rtrim(p.form_page, '/') <> '' then 'page'
          else 'unknown-contact' end
      end) = opts->>'report_value'
    ));
$$;





create or replace function site_content_private.public_config_before_controls() returns jsonb
language sql stable security definer set search_path='' as $$
  with addresses as (
    select p.path, i.kind, i.source_path, i.published_revision, i.published,
      case
        when i.trashed or i.published is null then 'hidden'
        when p.path <> i.published->>'path' then 'redirect'
        else 'published'
      end as state
    from site_content_private.library_paths p
    join site_content_private.library_items i on i.id = p.item
    where i.source_path is null or i.published_revision is distinct from 1
  ), listings as (
    select path, case state
      when 'hidden' then jsonb_build_object('state',state)
      when 'redirect' then jsonb_build_object('state',state,'to',published->>'path')
      else jsonb_build_object(
        'state',state, 'kind',kind, 'revision',published_revision, 'source',source_path,
        'title',published->>'title', 'summary',published->>'summary',
        'category',published#>>'{fields,category}', 'answer',published#>>'{fields,quickAnswer}',
        'card',jsonb_strip_nulls(jsonb_build_object(
          'walks',case when kind='trek' and published#>>'{fields,walkingDays}' ~ '^[1-9][0-9]{0,2}$' then (published#>>'{fields,walkingDays}')::int when kind='trek' then (
            select count(*) from jsonb_array_elements(published->'stages') s where s->>'kind'='walk'
          ) end,
          'altitude',published#>>'{fields,altitude}', 'character',published#>>'{fields,character}',
          'difficulty',published#>>'{fields,effortLabel}', 'fit',published#>>'{fields,fit}',
          'notFor',published#>>'{fields,notFor}', 'kicker',published#>>'{fields,kicker}',
          'teaser',published#>>'{fields,teaser}',
          'combine',case when kind='experience' then published#>>'{fields,combine}' end
        ))
      )
    end as entry from addresses
  )
  select jsonb_build_object(
    'integrations',(select config-array['googleClient','property','searchProperty']
      from site_content_private.integrations where slot=1),
    'pages',coalesce((select jsonb_object_agg(path,config-'focus') from site_content_private.page_settings),'{}'::jsonb)
        || coalesce((select jsonb_object_agg(a.path,coalesce(s.config-'focus','{}'::jsonb)||((a.published->'seo')-'focus'))
          from addresses a left join site_content_private.page_settings s on s.path=a.path
          where a.state='published'),'{}'::jsonb),
    'library',coalesce((select jsonb_object_agg(path,entry) from listings),'{}'::jsonb)
  );
$$;

notify pgrst,'reload schema';
commit;
