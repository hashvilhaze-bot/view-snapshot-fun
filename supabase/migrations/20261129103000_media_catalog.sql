begin;
create table if not exists site_content_private.media_assets(
 path text primary key check(path ~ '^/media/files/[a-f0-9]{64}\.[a-z0-9]{3,4}$'), name text not null, mime text not null,
 bytes integer not null check(bytes>0 and bytes<=25165824), meta jsonb not null default '{}', revision integer not null default 1,
 updated timestamptz not null default now()
);
revoke all on site_content_private.media_assets from public,anon,authenticated;
create or replace function public.editor_media(action text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a site_content_private.media_assets; k text:=args->>'path'; m jsonb:=args->'meta'; needle text:=left(coalesce(args->>'search',''),150);
begin
 if public.cms_access() is null then raise exception 'Access denied' using errcode='42501'; end if;
 if action='list' then
 return (select coalesce(jsonb_agg(to_jsonb(q) order by q.updated desc,q.path),'[]') from
 (select * from site_content_private.media_assets where
 (coalesce(args->>'use','file')='file' or split_part(mime,'/',1)=args->>'use') and
 (needle='' or position(lower(needle) in lower(name||' '||coalesce(meta->>'title','')||' '||coalesce(meta->>'alt','')))>0)
 order by updated desc,path limit 36 offset greatest(0,coalesce((args->>'offset')::int,0))) q);end if;
 if action='register' then
 insert into site_content_private.media_assets(path,name,mime,bytes,meta) values(k,left(args->>'name',200),left(args->>'mime',160),(args->>'bytes')::int,'{}') on conflict(path) do nothing;
 elsif action='update' then
 if jsonb_typeof(m) is distinct from 'object' or octet_length(m::text)>12000 then raise exception 'Invalid metadata' using errcode='22023';end if;
 update site_content_private.media_assets set meta=m, revision=revision+1,updated=now() where path=k and revision=(args->>'revision')::int returning * into a;
 if not found then raise exception 'Version conflict' using errcode='40001';end if;
 insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'media_metadata',k,a.name);
 elsif action<>'get' then raise exception 'Unknown action' using errcode='22023'; end if;
 select * into a from site_content_private.media_assets where path=k;
 return case when a.path is null then null else to_jsonb(a) end;
end;$$;
revoke all on function public.editor_media(text,jsonb) from public,anon,authenticated;
grant execute on function public.editor_media(text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
