begin;
create table site_content_private.library_items (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('trek','article','experience','destination','page')),
 source_path text unique,
 revision integer not null default 0,
 published_revision integer,
 trashed boolean not null default false,
 draft jsonb not null,
 published jsonb,
 updated_at timestamptz not null default now()
);
create table site_content_private.library_versions (
 item uuid not null references site_content_private.library_items(id),
 revision integer not null, doc jsonb not null, action text not null, actor text,
 created_at timestamptz not null default now(), primary key(item,revision)
);
-- Keep an old address reserved for its item even after a rename or soft deletion.
create table site_content_private.library_paths(path text primary key,item uuid not null references site_content_private.library_items(id));
revoke all on site_content_private.library_items,site_content_private.library_versions,site_content_private.library_paths from public,anon,authenticated;

create function site_content_private.library_allowed(k text) returns boolean language sql stable set search_path='' as $$
 select coalesce(a->>'role' in ('admin','site_editor') or ((a->'types') ? k),false) from (select public.cms_access() a) s;
$$;

create function public.library_read(item_id uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare i site_content_private.library_items;
begin
 if public.cms_access() is null then raise exception 'No access' using errcode='42501'; end if;
 if item_id is null then
 return (select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'title',draft->>'title','path',draft->>'path','summary',draft->>'summary','revision',revision,'live',published_revision,'trashed',trashed,'source',source_path,'updated',updated_at) order by updated_at desc,draft->>'title'),'[]'::jsonb)
 from site_content_private.library_items where site_content_private.library_allowed(kind)); end if;
 select * into i from site_content_private.library_items where id=item_id;
 if not found or not site_content_private.library_allowed(i.kind) then raise exception 'No access' using errcode='42501'; end if;
 return jsonb_build_object('doc',i.draft,'published',i.published,'revision',i.revision,'live',i.published_revision,'trashed',i.trashed,'source',i.source_path,'kind',i.kind,
 'history',(select coalesce(jsonb_agg(jsonb_build_object('revision',revision,'action',action,'at',created_at,'actor',actor) order by revision desc),'[]'::jsonb) from site_content_private.library_versions where item=i.id));
end; $$;

create function public.library_write(item_id uuid,item_kind text,expected integer,operation text,payload jsonb default null,restore_revision integer default null)
returns integer language plpgsql security definer set search_path='' as $$
declare i site_content_private.library_items; d jsonb; p text; next_rev integer; row_data jsonb; actor_name text:=site_content_private.google_email();
begin
 if item_id is null or not site_content_private.library_allowed(item_kind) then raise exception 'No access' using errcode='42501'; end if;
 if operation is null or operation not in ('draft','publish','trash','recover','restore','unpublish') then raise exception 'Invalid action' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(item_id::text,0));
 select * into i from site_content_private.library_items where id=item_id for update;
 if found and (i.kind<>item_kind or not site_content_private.library_allowed(i.kind)) then raise exception 'No access' using errcode='42501'; end if;
 if expected is distinct from coalesce(i.revision,0) then raise exception 'Version changed' using errcode='40001'; end if;
 if (i.id is null and operation not in ('draft','publish')) or
    (i.trashed and operation<>'recover') or (not i.trashed and operation='recover') or
    (operation='unpublish' and i.published_revision is null) then raise exception 'Invalid state' using errcode='22023'; end if;
 d:=case when operation in ('draft','publish') then payload else i.draft end;
 if operation='restore' then select doc into d from site_content_private.library_versions where item=item_id and revision=restore_revision; end if;
 p:=d->>'path';
 if d is null or jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>500000 or
   coalesce(length(trim(d->>'title')),0) not between 1 and 300 or
   p is null or length(p)>240 or (p<>'/' and p !~ '^/(?:[a-z0-9]+(?:-[a-z0-9]+)*/)*[a-z0-9]+(?:-[a-z0-9]+)*$') or
   jsonb_typeof(d->'fields') is distinct from 'object' or jsonb_typeof(d->'sections') is distinct from 'array' or
   jsonb_typeof(d->'stages') is distinct from 'array' or jsonb_typeof(d->'extensions') is distinct from 'array' or
   jsonb_typeof(d->'seo') is distinct from 'object' or
   (coalesce(d#>>'{seo,canonical}','')<>'' and d#>>'{seo,canonical}' !~ '^https://[^[:space:]]+$') or
   (coalesce(d#>>'{seo,image}','')<>'' and d#>>'{seo,image}' !~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$')
 then raise exception 'Invalid content' using errcode='22023'; end if;
 if p is distinct from i.source_path and not (case item_kind when 'trek' then p~'^/treks/[a-z0-9-]+$' and p not in ('/treks/compare','/treks/pokhara-hills') when 'experience' then p~'^/experiences/[a-z0-9-]+$' when 'article' then p~'^/knowledge/[a-z0-9-]+$' when 'destination' then p~'^/destinations/[a-z0-9-]+$' else p~'^/[a-z0-9-]+$' and p !~ '^/(admin|api|auth|profile|pilot|design-guide|assets|fonts|treks|destinations|knowledge|experiences)$' end)
 then raise exception 'Invalid address' using errcode='22023'; end if;
 if operation='publish' and ((item_kind<>'page' and coalesce(trim(d->>'summary'),'')='') or
 (item_kind='trek' and (jsonb_array_length(d->'stages') not between 1 and 65 or coalesce(trim(d#>>'{fields,fit}'),'')='' or coalesce(trim(d#>>'{fields,altitude}'),'')=''))) then raise exception 'Incomplete content' using errcode='22023'; end if;
 if operation='publish' then
 for row_data in select value from jsonb_array_elements(d->'stages') loop
 if coalesce(trim(row_data->>'start'),'')='' or coalesce(trim(row_data->>'end'),'')='' or coalesce(trim(row_data->>'story'),'')='' or coalesce(row_data->>'kind','') not in ('walk','acclimatization','transfer') then raise exception 'Incomplete day' using errcode='22023'; end if; end loop;
 if item_kind='article' and not exists (select 1 from jsonb_array_elements(d->'sections') s cross join lateral jsonb_array_elements(s->'blocks') b where jsonb_typeof(b)='string' and trim(b#>>'{}')<>'') then raise exception 'Article body required' using errcode='22023'; end if;
 end if;
 if exists(select from site_content_private.library_paths where path=p and item<>item_id) then raise exception 'Address in use' using errcode='23505'; end if;
 next_rev:=expected+1;
 insert into site_content_private.library_items(id,kind,revision,draft) values(item_id,item_kind,next_rev,d)
 on conflict(id) do update set revision=next_rev,draft=d,updated_at=now();
 if operation='publish' then
 insert into site_content_private.library_paths values(p,item_id) on conflict(path) do update set item=excluded.item where site_content_private.library_paths.item=excluded.item;
 if not found then raise exception 'Address in use' using errcode='23505'; end if;
 update site_content_private.library_items set published=d,published_revision=next_rev where id=item_id;
 elsif operation in ('trash','unpublish','recover') then
 update site_content_private.library_items set published=null,published_revision=null,trashed=operation='trash' where id=item_id;
 end if;
 insert into site_content_private.library_versions(item,revision,doc,action,actor) values(item_id,next_rev,d,operation,actor_name);
 insert into site_content_private.change_log(actor,action,target,detail) values(actor_name,'library_'||operation,p,d->>'title');
 return next_rev;
end; $$;

-- Public projection never returns unpublished copy, private identities or revision history.
create function public.library_public(address text) returns jsonb language sql stable security definer set search_path='' as $$
 select case when i.published is null or i.trashed then '{"state":"hidden"}'::jsonb
 when i.published->>'path'<>address then jsonb_build_object('state','redirect','path',i.published->>'path')
 else jsonb_build_object('state','published','kind',i.kind,'source',i.source_path,'doc',i.published) end
 from site_content_private.library_paths p join site_content_private.library_items i on i.id=p.item where p.path=address;
$$;
revoke all on function site_content_private.library_allowed(text),public.library_read(uuid),public.library_write(uuid,text,integer,text,jsonb,integer),public.library_public(text) from public,anon,authenticated;
grant execute on function public.library_read(uuid),public.library_write(uuid,text,integer,text,jsonb,integer) to authenticated;
grant execute on function public.library_public(text) to authenticated,anon;
notify pgrst,'reload schema';
commit;
