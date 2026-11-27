begin;
create table if not exists site_content_private.visual_docs (
 scope text primary key, revision integer not null, live integer, draft jsonb not null, published jsonb
);
create table if not exists site_content_private.visual_versions (
 scope text references site_content_private.visual_docs(scope), revision integer, operations jsonb not null,
 action text not null, created_at timestamptz not null default now(), primary key(scope,revision)
);
revoke all on site_content_private.visual_docs,site_content_private.visual_versions from public,anon,authenticated;

create or replace function site_content_private.visual_scopes(i site_content_private.library_items)
returns text[] language sql stable set search_path='' as $$
 select array['page:'||i.id,'part:header','part:menu','part:footer',
 'card:article','card:related-trek','card:trek','card:experience','card:destination','card:destination-menu-link','card:trek-link'] ||
 case when i.kind<>'page' then array['template:'||i.kind] else array[]::text[] end;
$$;
create or replace function public.visual_public(address text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',i.id,'source',i.source_path,'kind',i.kind,'layers',
   (select coalesce(jsonb_object_agg(scope,published),'{}'::jsonb) from site_content_private.visual_docs
    where scope=any(site_content_private.visual_scopes(i)) and published is not null and published<>'[]'::jsonb))
 from site_content_private.library_paths p join site_content_private.library_items i on p.item=i.id
 where p.path=address and not i.trashed and i.published->>'path'=address;
$$;
create or replace function public.visual_read(item_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare i site_content_private.library_items;
begin
 if coalesce(public.cms_access()->>'role','') not in ('admin','site_editor') then raise exception 'No access' using errcode='42501'; end if;
 select * into strict i from site_content_private.library_items where id=item_id and not trashed;
 return (select jsonb_object_agg(k,jsonb_build_object(
 'revision',coalesce(d.revision,0),'live',d.live,'draft',coalesce(d.draft,'[]'::jsonb),'published',coalesce(d.published,'[]'::jsonb),
 'history',(select coalesce(jsonb_agg(jsonb_build_object('revision',v.revision,'at',v.created_at,'action',v.action) order by v.revision desc),'[]'::jsonb)
 from (select revision,created_at,action from site_content_private.visual_versions where scope=k order by revision desc limit 30) v)))
 from unnest(site_content_private.visual_scopes(i)) k left join site_content_private.visual_docs d on d.scope=k);
end; $$;
create or replace function public.visual_write(item_id uuid, scope_key text, expected integer, operation text, operations jsonb, version_no integer default null)
returns integer language plpgsql security definer set search_path='' as $$
declare i site_content_private.library_items; d site_content_private.visual_docs; next_rev integer; value jsonb; entry jsonb;
begin
 if coalesce(public.cms_access()->>'role','') not in ('admin','site_editor') then raise exception 'No access' using errcode='42501'; end if;
 select * into strict i from site_content_private.library_items where id=item_id and not trashed;
 if scope_key is null or not (scope_key=any(site_content_private.visual_scopes(i))) then raise exception 'Scope mismatch' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('visual:'||scope_key,0));
 select * into d from site_content_private.visual_docs where scope=scope_key for update;
 if expected is distinct from coalesce(d.revision,0) then raise exception 'Version conflict' using errcode='40001'; end if;
 if operation='restore' then
  select v.operations into strict value from site_content_private.visual_versions v where v.scope=scope_key and v.revision=version_no;
 elsif operation in ('draft','publish') then value:=operations;
 else raise exception 'Invalid operation' using errcode='22023'; end if;
 if value is null or jsonb_typeof(value)<>'array' or octet_length(value::text)>220000 or jsonb_array_length(value)>500 then raise exception 'Invalid changes' using errcode='22023'; end if;
 for entry in select jsonb_array_elements(value) loop
  if not coalesce(entry->>'op' in ('edit','insert','copy','move','remove'),false) or coalesce(entry->>'target','') !~ '^[A-Za-z0-9_-]{1,96}$' then raise exception 'Invalid element' using errcode='22023'; end if;
 end loop;
 next_rev:=expected+1;
 insert into site_content_private.visual_docs(scope,revision,draft) values(scope_key,next_rev,value)
 on conflict(scope) do update set revision=next_rev,draft=value;
 if operation='publish' then update site_content_private.visual_docs set live=next_rev,published=value where scope=scope_key; end if;
 insert into site_content_private.visual_versions(scope,revision,operations,action) values(scope_key,next_rev,value,operation);
 insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'visual_'||operation,scope_key,i.draft->>'title');
 return next_rev;
end; $$;
revoke all on function site_content_private.visual_scopes(site_content_private.library_items),public.visual_public(text),public.visual_read(uuid),public.visual_write(uuid,text,integer,text,jsonb,integer) from public,anon,authenticated;
grant execute on function public.visual_public(text) to anon,authenticated;
grant execute on function public.visual_read(uuid),public.visual_write(uuid,text,integer,text,jsonb,integer) to authenticated;
notify pgrst,'reload schema';
commit;
