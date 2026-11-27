begin;
create function site_content_private.valid_library_doc(d jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare s jsonb; b jsonb; e jsonb; field_key text;
begin
 if jsonb_typeof(d) is distinct from 'object' or not(d ?& array['title','path','summary','fields','sections','stages','extensions','seo']) then return false; end if;
 foreach field_key in array array['title','path','summary'] loop if jsonb_typeof(d->field_key) is distinct from 'string' then return false; end if; end loop;
 foreach field_key in array array['stages','extensions','sections'] loop if jsonb_typeof(d->field_key) is distinct from 'array' then return false; end if; end loop;
 if jsonb_typeof(d->'fields') is distinct from 'object' or jsonb_typeof(d->'seo') is distinct from 'object' then return false; end if;
 if exists(select from jsonb_each(d->'fields') f where jsonb_typeof(f.value)<>'string') then return false; end if;
 if exists(select from jsonb_each(d->'seo') f where case when f.key='noindex' then jsonb_typeof(f.value)<>'boolean' else f.key not in ('title','description','image','canonical','focus') or jsonb_typeof(f.value)<>'string' end) then return false; end if;
 for s in select value from jsonb_array_elements(d->'sections') loop
 if not(s ?& array['id','title','blocks']) or jsonb_typeof(s->'id')<>'string' or jsonb_typeof(s->'title')<>'string' or jsonb_typeof(s->'blocks')<>'array' then return false; end if;
 for b in select value from jsonb_array_elements(s->'blocks') loop
 if jsonb_typeof(b)<>'string' and (jsonb_typeof(b)<>'object' or jsonb_typeof(b->'heading') is distinct from 'string') then return false; end if; end loop;
 end loop;
 for s in select value from jsonb_array_elements(d->'stages') loop
 if jsonb_typeof(s) is distinct from 'object' or not(s ?& array['id','start','end','kind','time','story']) or exists(select from jsonb_each(s) f where jsonb_typeof(f.value)<>'string') or s->>'kind' not in ('walk','acclimatization','transfer') then return false; end if; end loop;
 for e in select value from jsonb_array_elements(d->'extensions') loop
 if not(e ?& array['title','description','timing']) or exists(select from jsonb_each(e-'stages') f where jsonb_typeof(f.value)<>'string') then return false; end if;
 if e ? 'stages' then if jsonb_typeof(e->'stages') is distinct from 'array' then return false; end if;
 if exists(select from jsonb_array_elements(e->'stages') f where jsonb_typeof(f)<>'string') then return false; end if; end if;
 end loop;
 return (select count(*)=count(distinct x->>'id') from jsonb_array_elements(d->'sections') x)
 and (select count(*)=count(distinct x->>'id') from jsonb_array_elements(d->'stages') x);
end; $$;
alter table site_content_private.library_items add constraint library_valid_draft check(site_content_private.valid_library_doc(draft)),
 add constraint library_fixed_template_path check(source_path is null or kind not in ('page','destination') or draft->>'path'=source_path);
revoke all on function site_content_private.valid_library_doc(jsonb) from public,anon,authenticated;
commit;
