begin;
create or replace function public.cms_public_config() returns jsonb language sql stable security definer set search_path='' as $$
 with addresses as (
 select p.path,i.kind,i.source_path,i.published_revision,i.published,
 case when i.trashed or i.published is null then 'hidden' when p.path<>i.published->>'path' then 'redirect' else 'published' end as state
 from site_content_private.library_paths p join site_content_private.library_items i on i.id=p.item
 where i.source_path is null or i.published_revision is distinct from 1
 )
 select jsonb_build_object(
 'integrations',(select config-array['googleClient','property','searchProperty'] from site_content_private.integrations where slot=1),
 'pages',coalesce((select jsonb_object_agg(path,config-'focus') from site_content_private.page_settings),'{}'::jsonb)
 ||coalesce((select jsonb_object_agg(a.path,coalesce(s.config-'focus','{}'::jsonb)||((a.published->'seo')-'focus')) from addresses a left join site_content_private.page_settings s on s.path=a.path where a.state='published'),'{}'::jsonb),
 'library',coalesce((select jsonb_object_agg(path,case state when 'hidden' then jsonb_build_object('state',state) when 'redirect' then jsonb_build_object('state',state,'to',published->>'path')
 else jsonb_build_object('state',state,'kind',kind,'revision',published_revision,'source',source_path,'title',published->>'title','summary',published->>'summary','category',published#>>'{fields,category}','answer',published#>>'{fields,quickAnswer}') end) from addresses),'{}'::jsonb));
$$;
notify pgrst,'reload schema';
commit;
