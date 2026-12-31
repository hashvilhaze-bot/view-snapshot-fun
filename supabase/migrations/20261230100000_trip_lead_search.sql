-- Search the same authorized, filtered set for both the paginated list and CSV export.
-- Keep literal matches for names and email addresses. Ignore phone punctuation.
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
  cross join lateral (
    select lower(trim(left(coalesce(opts->>'search', ''), 160))) as term
  ) q
  where (l.archived_at is not null) = coalesce((opts->>'trash')::boolean, false)
    and (
      q.term = ''
      or strpos(lower(l.payload->>'name'), q.term) > 0
      or strpos(lower(l.payload->>'email'), q.term) > 0
      or (q.term ~ '^[+0-9() .-]+$'
        and strpos(regexp_replace(l.payload->>'phone', '[^0-9]', '', 'g'),
                   nullif(regexp_replace(q.term, '[^0-9]', '', 'g'), '')) > 0)
    )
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
revoke all on function site_content_private.filtered_leads(jsonb) from public,anon,authenticated;
