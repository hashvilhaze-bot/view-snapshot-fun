begin;
-- Invoked only by an operator performing the approved import. Never exposed to PostgREST roles.
create function site_content_private.import_library_original(k text, baseline jsonb) returns void language plpgsql set search_path='' as $$
declare p text:=baseline->>'path'; item_key uuid; legacy_key text; old_row record; next_doc jsonb; v integer:=1; settings jsonb;
begin
 select config into settings from site_content_private.page_settings where path=p;
 baseline:=jsonb_set(baseline,'{seo}',coalesce(settings,'{}'::jsonb));
 insert into site_content_private.library_items(kind,source_path,draft,published,revision,published_revision)
 values(k,p,baseline,baseline,1,1) on conflict(source_path) do nothing returning id into item_key;
 if item_key is null then return; end if;
 insert into site_content_private.library_paths values(p,item_key);
 insert into site_content_private.library_versions(item,revision,doc,action) values(item_key,1,baseline,'original');
 legacy_key:=case when k='trek' then split_part(p,'/',3) when p='/' then 'home' end;
 for old_row in select r.*,u.email from public.trek_revisions r left join auth.users u on u.id=r.edited_by where r.slug=legacy_key order by r.revision loop
   v:=v+1;
   if k='trek' then
     next_doc:=baseline||jsonb_build_object('summary',old_row.content->>'description','stages',old_row.content->'stages','fields',(baseline->'fields')||jsonb_build_object('altitude',old_row.content->>'altitude','difference',old_row.content->>'difference'));
   else
     next_doc:=baseline||jsonb_build_object('title',concat_ws(' ',nullif(old_row.content->>'titleStart',''),nullif(old_row.content->>'titleAccent',''),nullif(old_row.content->>'titleEnd','')),'summary',old_row.content->>'intro','fields',(baseline->'fields')||(old_row.content-'intro'));
   end if;
   insert into site_content_private.library_versions(item,revision,doc,action,actor,created_at)
     values(item_key,v,next_doc,case when old_row.published then 'publish' else 'draft' end,old_row.email,old_row.created_at);
   update site_content_private.library_items set draft=next_doc,revision=v,updated_at=old_row.created_at,
     published=case when old_row.published then next_doc else published end,
     published_revision=case when old_row.published then v else published_revision end where id=item_key;
 end loop;
end; $$;
revoke all on function site_content_private.import_library_original(text,jsonb) from public,anon,authenticated;
commit;
