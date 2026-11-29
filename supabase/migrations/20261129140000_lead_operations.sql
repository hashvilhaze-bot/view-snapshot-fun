begin;
alter table site_content_private.leads
  add column if not exists attribution jsonb,
  add column if not exists archived_at timestamptz;
create index if not exists library_versions_event on site_content_private.library_versions(created_at,action);

create or replace function public.cms_submit_lead(ticket uuid, form_kind text, origin_path text, source_channel text, fields jsonb, challenge text, attribution jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare accepted boolean; fresh boolean; p text;
begin
 if jsonb_typeof(attribution) is distinct from 'object' or octet_length(attribution::text)>2400
 or attribution-array['form_page','landing_page','campaign'] <> '{}'::jsonb or jsonb_typeof(attribution->'campaign') is distinct from 'object'
 or (attribution->'campaign')-array['utm_source','utm_medium','utm_campaign'] <> '{}'::jsonb
 or exists(select from jsonb_each(attribution->'campaign') t where jsonb_typeof(t.value)<>'string' or length(t.value#>>'{}')>100 or (t.value#>>'{}') ~ '[[:cntrl:]]')
 then raise exception 'Invalid attribution' using errcode='22023'; end if;
 foreach p in array array[origin_path, attribution->>'form_page', attribution->>'landing_page'] loop
   if p is null or p !~ '^/[a-z0-9/-]{0,239}$' or p ~ '^/(admin|auth|profile|api|pilot|design-guide)(/|$)' then raise exception 'Invalid page' using errcode='22023'; end if;
 end loop;
 perform pg_advisory_xact_lock(45672,hashtext(ticket::text));
 select not exists(select from site_content_private.leads where id=ticket) into fresh;
 accepted:=public.cms_receive_lead(ticket,form_kind,origin_path,source_channel,fields,challenge);
 if accepted and fresh then update site_content_private.leads l set attribution=cms_submit_lead.attribution where l.id=ticket; end if;
 return accepted;
end; $$;
revoke all on function public.cms_submit_lead(uuid,text,text,text,jsonb,text,jsonb) from public;
grant execute on function public.cms_submit_lead(uuid,text,text,text,jsonb,text,jsonb) to anon,authenticated;

create or replace function site_content_private.filtered_leads(opts jsonb) returns setof site_content_private.leads
language sql stable set search_path='' as $$
 select l.* from site_content_private.leads l where (l.archived_at is not null)=coalesce((opts->>'trash')::boolean,false)
 and (coalesce(opts->>'status','')='' or l.status=opts->>'status')
 and (coalesce(opts->>'form','')='' or l.form=opts->>'form')
 and (coalesce(opts->>'assignee','')='' or coalesce(l.assignee,'unassigned')=opts->>'assignee')
 and (coalesce(opts->>'channel','')='' or l.channel=opts->>'channel')
 and (coalesce(opts->>'origin_page','')='' or l.origin_page=opts->>'origin_page')
 and (not coalesce((opts->>'due')::boolean,false) or (l.follow_up <= (now() at time zone 'Asia/Jerusalem')::date and l.status not in ('won','irrelevant')));
$$;

-- Retain the role checks and existing implementations for other operations.
do $$ begin
 if to_regprocedure('site_content_private.cms_read_base(text,jsonb)') is null then
   alter function public.cms_read(text,jsonb) rename to cms_read_base;
   alter function public.cms_read_base(text,jsonb) set schema site_content_private;
   alter function public.cms_edit(text,text,integer,jsonb) rename to cms_edit_base;
   alter function public.cms_edit_base(text,text,integer,jsonb) set schema site_content_private;
 end if;
end $$;
create or replace function public.cms_read(section text, opts jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare a jsonb:=public.cms_access(); d int:=coalesce((opts->>'days')::int,30);
 off_rows int:=greatest(0,coalesce((opts->>'offset')::int,0)); rows jsonb; staff jsonb;
begin
 if section='history' then
   rows:=site_content_private.cms_read_base('history',opts);
   return (select coalesce(jsonb_agg(h.event||jsonb_strip_nulls(jsonb_build_object('item',i.id,'kind',i.kind,'revision',v.revision,
     'previous_title',case when last.doc->>'title' is distinct from v.doc->>'title' then last.doc->>'title' end)) order by h.ord),'[]')
    from jsonb_array_elements(rows) with ordinality h(event,ord)
    left join site_content_private.library_paths lp on h.event->>'action' like 'library_%' and lp.path=h.event->>'target'
    left join lateral(select version.* from site_content_private.library_versions version
      where version.created_at=(h.event->>'created_at')::timestamptz and 'library_'||version.action=h.event->>'action'
      and version.actor=h.event->>'actor' and version.doc->>'path'=h.event->>'target'
      order by version.revision desc limit 1) v on true
    left join site_content_private.library_items i on i.id=coalesce(v.item,lp.item)
    left join site_content_private.library_versions last on last.item=v.item and last.revision=v.revision-1);
 end if;
 if section not in ('leads','lead_export','reports','overview','calendar') then return site_content_private.cms_read_base(section,opts); end if;
 if not coalesce(case when section='calendar' then a->>'role' in ('admin','site_editor')
 when section='lead_export' or (section='leads' and coalesce((opts->>'trash')::boolean,false)) then a->>'role'='admin' and (a->>'crm')::boolean
 else (a->>'crm')::boolean end,false) then raise exception 'Access denied' using errcode='42501'; end if;
 if d not in (7,30,90,365) then raise exception 'Invalid period' using errcode='22023'; end if;
 if section='lead_export' then
   select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc,s.id),'[]') into rows from
    (select id,created_at,status,form,origin_page,channel,attribution,payload,assignee,follow_up from site_content_private.filtered_leads(opts)) s;
   insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'lead_export','leads',jsonb_array_length(rows)::text);
   return rows;
 elsif section='leads' then
   select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc,s.id),'[]') into rows from
    (select l.id,l.created_at,l.status,l.form,l.origin_page,l.channel,l.attribution,l.payload,l.assignee,l.follow_up,l.version,l.delivery,l.archived_at,
     coalesce((select jsonb_agg(jsonb_build_object('actor',n.actor,'body',n.body,'created_at',n.created_at) order by n.id desc) from site_content_private.lead_notes n where n.lead_id=l.id),'[]') notes
     from site_content_private.filtered_leads(opts) l order by created_at desc,id limit 31 offset off_rows) s;
   select coalesce(jsonb_agg(email order by email),'[]') into staff from site_content_private.team_members where crm and state='active';
   return jsonb_build_object('rows',rows,'staff',staff,
    'channels',array(select distinct channel from site_content_private.leads where (archived_at is not null)=coalesce((opts->>'trash')::boolean,false) order by 1),
    'origins',array(select distinct origin_page from site_content_private.leads where (archived_at is not null)=coalesce((opts->>'trash')::boolean,false) order by 1));
 elsif section='overview' then
   return (select jsonb_build_object('leads',count(*) filter(where created_at>=now()-interval '30 days'),'won',count(*) filter(where created_at>=now()-interval '30 days' and status='won'),
   'due',count(*) filter(where follow_up<=(now() at time zone 'Asia/Jerusalem')::date and status not in ('won','irrelevant'))) from site_content_private.leads where archived_at is null);
 elsif section='reports' then
   return (select coalesce(jsonb_agg(to_jsonb(s) order by leads desc),'[]') from
    (select form,origin_page,channel,coalesce(attribution->>'form_page',case when form='quote' then '/quote' when payload->>'source'='contact-page' then '/contact' end,'') form_page,
     coalesce(attribution->'campaign'->>'utm_campaign','') campaign,count(*) leads,count(*) filter(where status='won') won
     from site_content_private.leads where archived_at is null and created_at>=now()-make_interval(days=>d) group by 1,2,3,4,5) s);
 end if;
 -- A verified date from the original site takes precedence. An import or draft is not a publication.
 return (with items as (
    select i.id,i.published->>'title' title,i.published->>'path' path,
       coalesce(i.source_path,first_pub.doc->>'path',i.published->>'path') date_key,
       case when i.source_path is null then (first_pub.created_at at time zone 'Asia/Jerusalem')::date end first_date
    from site_content_private.library_items i left join lateral
      (select v.doc,v.created_at from site_content_private.library_versions v where v.item=i.id and v.action='publish' order by v.revision limit 1) first_pub on true
    where i.kind='article' and not i.trashed and i.published_revision is not null),
  entries as (select i.id,i.title,i.path,i.date_key,c.published_on manual_date,coalesce(c.published_on,i.first_date) published_on,
      array(select lp.path from site_content_private.library_paths lp where lp.item=i.id) paths,
      (select count(*) from site_content_private.leads l where l.archived_at is null and l.created_at>=now()-make_interval(days=>d) and exists
       (select from site_content_private.library_paths lp where lp.item=i.id and lp.path in (l.origin_page,l.attribution->>'form_page'))) leads
    from items i left join site_content_private.article_calendar c on c.path=i.date_key)
  select jsonb_build_object('articles',coalesce(jsonb_agg(to_jsonb(entries) order by published_on desc nulls last,title),'[]'),
   'dates',coalesce(jsonb_object_agg(path,published_on) filter(where published_on is not null),'{}'),
   'leads',coalesce(jsonb_object_agg(path,leads),'{}')) from entries);
end; $$;

create or replace function public.cms_edit(action_name text,target_key text,expected integer,value jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare a jsonb:=public.cms_access(); l site_content_private.leads;
begin
 if action_name in ('lead_trash','lead_recover','lead','retry') then
   if not coalesce((a->>'crm')::boolean,false) or (action_name in ('lead_trash','lead_recover') and a->>'role' is distinct from 'admin')
     then raise exception 'Access denied' using errcode='42501'; end if;
   perform pg_advisory_xact_lock(34507,hashtext(target_key));
   select * into strict l from site_content_private.leads where id=target_key::uuid for update;
   if action_name in ('lead_trash','lead_recover') then
     if l.version is distinct from expected or (l.archived_at is null)<>(action_name='lead_trash') then raise exception 'Version conflict' using errcode='40001';end if;
     update site_content_private.leads set archived_at=case when action_name='lead_trash' then now() end,version=version+1 where id=l.id;
     insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),action_name,target_key,'');
     return;
   elsif l.archived_at is not null then raise exception 'Archived lead' using errcode='40001';end if;
 end if;
 perform site_content_private.cms_edit_base(action_name,target_key,expected,value);
end; $$;
revoke all on function site_content_private.filtered_leads(jsonb),site_content_private.cms_edit_base(text,text,integer,jsonb),site_content_private.cms_read_base(text,jsonb) from public,anon,authenticated;
revoke all on function public.cms_read(text,jsonb), public.cms_edit(text,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.cms_read(text,jsonb), public.cms_edit(text,text,integer,jsonb) to authenticated;
create or replace function public.cms_receive_lead(ticket uuid, form_kind text, origin_path text, source_channel text, fields jsonb, challenge text)
returns boolean language plpgsql security definer set search_path='' as $$
declare check_row site_content_private.form_checks; rid bigint; old_row site_content_private.leads; widget text; secret_value text; verdict jsonb;
begin
 if ticket is null or form_kind is null or form_kind not in ('contact','quote')
 or coalesce(origin_path,'') !~ '^/[a-z0-9/-]{0,239}$' or length(coalesce(source_channel,'')) not between 1 and 120 or source_channel ~ '[[:cntrl:]<>@?#&=]'
 or jsonb_typeof(fields) is distinct from 'object' or octet_length(fields::text)>24000
 or length(trim(coalesce(fields->>'name',''))) not between 1 and 160
 or coalesce(fields->>'phone','') !~ '^[+0-9 .()-]{7,30}$' or length(regexp_replace(fields->>'phone','[^0-9]','','g')) not between 7 and 15
 or (form_kind='contact' and length(trim(coalesce(fields->>'note','')))=0)
 or exists(select from jsonb_each(fields) f where jsonb_typeof(f.value)<>'string' or length(f.value#>>'{}')>6500)
 or fields-array['name','phone','email','note','source','dates','travelers','interests','selected','considered','quizAnswers','matchAnswers','fitScores','contextSource','signedIn']<>'{}'::jsonb
 then raise exception 'Invalid submission' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(45672,hashtext(ticket::text));
 select * into old_row from site_content_private.leads where id=ticket;
 if found then
   if old_row.payload<>fields or old_row.form<>form_kind then raise exception 'Submission conflict'; end if;
   return true;
 end if;
 perform pg_advisory_xact_lock(45673,hashtext(fields->>'phone'));
 if (select count(*) from site_content_private.leads where payload->>'phone'=fields->>'phone' and created_at>now()-interval '10 minutes')>=5
 then raise exception 'Please try later'; end if;
 select config->>'turnstile' into widget from site_content_private.integrations where slot=1;
 if coalesce(widget,'')<>'' then
   select decrypted_secret into secret_value from vault.decrypted_secrets where name='hashvil_turnstile_secret';
   if secret_value is null or coalesce(length(challenge),0) not between 1 and 2048 then raise exception 'Verification required'; end if;
   select * into check_row from site_content_private.form_checks where form_checks.ticket=cms_receive_lead.ticket;
   if not found or check_row.token_hash<>md5(challenge) or check_row.created_at<now()-interval '5 minutes' then
     select net.http_post(url:='https://challenges.cloudflare.com/turnstile/v0/siteverify',
       body:=jsonb_build_object('secret',secret_value,'response',challenge,'idempotency_key',gen_random_uuid()),timeout_milliseconds:=10000) into rid;
     insert into site_content_private.form_checks values(ticket,md5(challenge),rid,now()) on conflict on constraint form_checks_pkey do update
       set token_hash=excluded.token_hash,request_id=excluded.request_id,created_at=excluded.created_at;
     return false;
   end if;
   select case when status_code=200 then content::jsonb else '{}'::jsonb end into verdict from net._http_response where id=check_row.request_id;
   if not found then return false; end if;
   if verdict->>'success' is distinct from 'true' or verdict->>'action' is distinct from 'lead' then raise exception 'Verification failed'; end if;
   delete from site_content_private.form_checks where form_checks.ticket=cms_receive_lead.ticket;
 end if;
 insert into site_content_private.leads(id,form,origin_page,channel,payload) values(ticket,form_kind,origin_path,source_channel,fields);
 return true;
end; $$;
create or replace function site_content_private.deliver_leads() returns void
language plpgsql security definer set search_path='' as $$
declare endpoint text; entry record; rid bigint;
begin
 if not pg_try_advisory_xact_lock(17814155) then return; end if;
 delete from site_content_private.form_checks where created_at<now()-interval '10 minutes';
 select decrypted_secret into endpoint from vault.decrypted_secrets where name='hashvil_make_webhook';
 if endpoint is null then return; end if;
 update site_content_private.leads l set delivery=case when r.status_code between 200 and 299 then 'sent'
  when l.attempts>=5 then 'failed' else 'retry' end
 from net._http_response r where l.delivery='queued' and l.request_id=r.id;
 update site_content_private.leads set delivery=case when attempts>=5 then 'failed' else 'retry' end
   where delivery='queued' and queued_at<now()-interval '12 minutes';
 for entry in select * from site_content_private.leads where archived_at is null and (delivery='pending'
 or (delivery='retry' and queued_at < now() - interval '1 minute' * greatest(1,attempts*attempts)))
 order by created_at limit 50 for update skip locked loop
   select net.http_post(url:=endpoint,body:=entry.payload||jsonb_build_object('submittedAt',entry.created_at,'submissionId',entry.id,'originPage',entry.origin_page,'channel',entry.channel),timeout_milliseconds:=10000) into rid;
   update site_content_private.leads set delivery='queued',attempts=attempts+1,request_id=rid,queued_at=now() where id=entry.id;
 end loop;
end; $$;
notify pgrst,'reload schema';
commit;
