begin;
create or replace function public.cms_public_config() returns jsonb
language sql stable security definer set search_path='' as $$
  with published as (
    select i.kind, i.published->>'path' as path, i.published->>'title' as title,
      coalesce(c.published_on::timestamp at time zone 'Asia/Jerusalem',
        case when i.source_path is null then first_pub.created_at end) as first_published
    from site_content_private.library_items i
    left join lateral (
      select v.created_at, v.doc->>'path' as first_path from site_content_private.library_versions v
      where v.item=i.id and v.action='publish' order by v.revision limit 1
    ) first_pub on true
    left join site_content_private.article_calendar c
      on i.kind='article' and c.path=coalesce(i.source_path,first_pub.first_path,i.published->>'path')
    where not i.trashed and i.published is not null and i.published_revision is not null
      and i.kind in ('article','trek')
  ), ranked as (
    select *, row_number() over(partition by kind order by first_published desc nulls last, path) as pos
    from published
  )
  select site_content_private.public_config_before_controls() || jsonb_build_object(
    'controls', (select jsonb_object_agg(section,config) from site_content_private.site_controls),
    'recentContent', coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'path',path,'title',title)
      order by pos, first_published desc nulls last, kind) from ranked where pos<=2),'[]'::jsonb)
  )
$$;
revoke all on function public.cms_public_config() from public;
grant execute on function public.cms_public_config() to anon, authenticated;
notify pgrst,'reload schema';
commit;
