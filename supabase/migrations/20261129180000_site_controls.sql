begin;

create table if not exists site_content_private.site_controls (
  section text primary key check(section in ('site_brand','site_menus','site_redirects')),
  config jsonb not null default '{}', version integer not null default 0
);
revoke all on site_content_private.site_controls from public,anon,authenticated;
insert into site_content_private.site_controls(section) values ('site_brand'),('site_menus'),('site_redirects') on conflict do nothing;

do $$ begin
  if to_regprocedure('site_content_private.public_config_before_controls()') is null then
    alter function public.cms_public_config() rename to public_config_before_controls;
    alter function public.public_config_before_controls() set schema site_content_private;
  end if;
end $$;
revoke all on function site_content_private.public_config_before_controls() from public,anon,authenticated;
create or replace function public.cms_public_config() returns jsonb language sql stable security definer set search_path='' as $$
  select site_content_private.public_config_before_controls() || jsonb_build_object('controls',
    (select jsonb_object_agg(section,config) from site_content_private.site_controls))
$$;
revoke all on function public.cms_public_config() from public;
grant execute on function public.cms_public_config() to anon,authenticated;

create or replace function site_content_private.route_address(s text) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(length(s) between 1 and 300 and (s='/' or s ~ '^/[[:alnum:]א-ת._~/-]+$')
   and (s='/' or right(s,1)<>'/') and s !~ '//|(^|/)\.{1,2}(/|$)'
   and s !~* '^/(admin|api|auth|profile|pilot|design-guide|media|assets|fonts|__l5e|journal/assets|src|node_modules|_build|_server|_serverFn)(/|$)|^/(sitemap\.xml|robots\.txt|favicon\.[^/]+)$',false)
$$;
create or replace function site_content_private.menu_link(item jsonb) returns boolean language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(item)='object' and item-array['label','href']='{}' and jsonb_typeof(item->'label')='string'
   and length(trim(item->>'label')) between 1 and 100 and jsonb_typeof(item->'href')='string'
   and length(item->>'href') between 1 and 800 and (item->>'href') !~ '[[:space:][:cntrl:]\\]'
   and ((item->>'href') ~ '^/($|[^/])' or (item->>'href') ~* '^https://[^/@?#]+([/?#]|$)'), false)
$$;
revoke all on function site_content_private.route_address(text), site_content_private.menu_link(jsonb) from public,anon,authenticated;

create or replace function public.site_controls(control_key text, expected_version integer, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  member text:=public.cms_access()->>'role'; saved site_content_private.site_controls; entry jsonb; child jsonb;
  section_name text; pair record; edges jsonb; seen text[]; dest text; auto_routes jsonb;
begin
  if control_key is null or control_key not in ('site_brand','site_menus','site_redirects')
    or not coalesce(member='admin' or (member='site_editor' and control_key='site_menus'),false)
    then raise exception 'Access denied' using errcode='42501'; end if;
  if payload is null then
    select * into strict saved from site_content_private.site_controls where section=control_key;
  else
    select * into strict saved from site_content_private.site_controls where section=control_key for update;
    if expected_version is distinct from saved.version then raise exception 'Concurrent change' using errcode='40001'; end if;
    if jsonb_typeof(payload)<>'object' or octet_length(payload::text)>120000 then raise exception 'Invalid settings' using errcode='22023'; end if;
    if control_key='site_brand' then
      if payload-array['name','title','description','logo','icon','share']<>'{}' or exists (
        select from jsonb_each(payload) p where jsonb_typeof(p.value)<>'string' or
        length(p.value#>>'{}')>case p.key when 'name' then 80 when 'title' then 160 when 'description' then 500 else 800 end or
        (p.key in ('logo','icon','share') and (p.value#>>'{}')<>'' and
          ((p.value#>>'{}') !~* '^(/[^/]|https://[^/@?#]+([/?#]|$))' or (p.value#>>'{}') ~ '[[:space:][:cntrl:]\\]')))
        then raise exception 'Invalid identity' using errcode='22023'; end if;
    elsif control_key='site_menus' then
      if payload-array['header','footer']<>'{}' then raise exception 'Invalid menu' using errcode='22023'; end if;
      for section_name in select jsonb_object_keys(payload) loop
        if jsonb_typeof(payload->section_name)<>'array' or jsonb_array_length(payload->section_name)>40 then raise exception 'Invalid menu' using errcode='22023'; end if;
        for entry in select jsonb_array_elements(payload->section_name) loop
          if section_name='header' and entry ? 'children' then
            if jsonb_typeof(entry)<>'object' or entry-array['label','children']<>'{}' or jsonb_typeof(entry->'label') is distinct from 'string'
               or length(trim(entry->>'label')) not between 1 and 100 or jsonb_typeof(entry->'children') is distinct from 'array'
               or jsonb_array_length(entry->'children') not between 1 and 40 then raise exception 'Invalid submenu' using errcode='22023'; end if;
            for child in select jsonb_array_elements(entry->'children') loop
              if not site_content_private.menu_link(child) then raise exception 'Invalid menu link' using errcode='22023'; end if;
            end loop;
          elsif not site_content_private.menu_link(entry) then raise exception 'Invalid menu link' using errcode='22023'; end if;
        end loop;
      end loop;
    else
      if payload-array['items']<>'{}' or jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items')>250
        then raise exception 'Invalid rules' using errcode='22023'; end if;
      select coalesce(jsonb_object_agg(p.path,i.published->>'path'),'{}') into auto_routes from site_content_private.library_paths p
        join site_content_private.library_items i on i.id=p.item where not i.trashed and i.published is not null and i.published->>'path'<>p.path;
      edges:=auto_routes;
      for entry in select jsonb_array_elements(payload->'items') loop
        if jsonb_typeof(entry)<>'object' or entry-array['from','to']<>'{}' or not site_content_private.route_address(entry->>'from')
          or not site_content_private.route_address(entry->>'to') or entry->>'from'='/' or edges ? (entry->>'from')
          then raise exception 'Invalid or duplicate source' using errcode='22023'; end if;
        edges:=edges||jsonb_build_object(entry->>'from',entry->>'to');
      end loop;
      for pair in select * from jsonb_each_text(edges) loop
        seen:=array[pair.key]; dest:=pair.value;
        while edges ? dest loop
          if dest=any(seen) then raise exception 'Redirect cycle' using errcode='22023'; end if;
          seen:=array_append(seen,dest); dest:=edges->>dest;
        end loop;
        if exists (
          select from site_content_private.library_paths p join site_content_private.library_items i on i.id=p.item
          where p.path=dest and (i.trashed or i.published is null)
        ) then raise exception 'Choose a published destination' using errcode='22023'; end if;
      end loop;
    end if;
    update site_content_private.site_controls set config=payload,version=version+1 where section=control_key returning * into saved;
    insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),control_key,control_key,'');
  end if;
  return jsonb_build_object('version',saved.version,'config',saved.config);
end $$;
revoke all on function public.site_controls(text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.site_controls(text,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
