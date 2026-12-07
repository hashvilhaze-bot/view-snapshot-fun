begin;

-- Reserve account creation for the staff roster. Invitation acceptance separately
-- checks the one-time token and verified Google identity before enabling CMS access.
create or replace function site_content_private.allow_staff_signup()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'provider' is distinct from 'google' or not exists (
    select from site_content_private.team_members m
    where m.email = lower(new.email) and (m.user_id is null or m.user_id = new.id)
      and (m.state = 'active' or (m.state = 'invited' and m.expires_at > now()))
  ) then
    raise exception 'Registration is restricted' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function site_content_private.allow_staff_signup() from public, anon, authenticated;
create or replace trigger hashvil_staff_signup before insert on auth.users
for each row execute function site_content_private.allow_staff_signup();

create or replace function site_content_private.route_address(s text) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(length(s) between 1 and 300 and (s='/' or s ~ '^/[[:alnum:]א-ת._~/-]+$')
   and (s='/' or right(s,1)<>'/') and s !~ '//|(^|/)\.{1,2}(/|$)'
   and s !~* '^/(admin|admin-5452|brand|api|auth|profile|pilot|design-guide|media|assets|fonts|__l5e|journal/assets|src|node_modules|_build|_server|_serverFn)(/|$)|^/(sitemap\.xml|robots\.txt|favicon\.[^/]+)$',false)
$$;

alter table site_content_private.media_assets drop constraint media_assets_origin_check;
alter table site_content_private.media_assets add constraint media_assets_origin_check check (
  bytes > 0 and (
    (not builtin and path ~ '^/media/files/[a-f0-9]{64}\.[a-z0-9]{3,4}$' and bytes <= 25165824)
    or (builtin and path ~ '^/(brand/hashvil-(logo(-light)?|symbol)\.svg|media/site/([a-z0-9-]+/)*[a-z0-9-]+\.jpg|__l5e/assets-v1/[a-f0-9-]{36}/[a-zA-Z0-9_.-]+|(journal|nav)/[a-z0-9-]+\.webp|favicon\.png)$')
  )
);
insert into site_content_private.media_assets(path,name,mime,bytes,meta,updated,builtin)
values
 ('/brand/hashvil-logo.svg','hashvil-logo.svg','image/svg+xml',7229,'{"title":"לוגו השביל הזה","alt":"השביל הזה, מתחיל כאן"}',now(),true),
 ('/brand/hashvil-logo-light.svg','hashvil-logo-light.svg','image/svg+xml',7229,'{"title":"לוגו השביל הזה לרקע כהה","alt":"השביל הזה, מתחיל כאן"}',now(),true),
 ('/brand/hashvil-symbol.svg','hashvil-symbol.svg','image/svg+xml',442,'{"title":"סמל קו ההרים","alt":"קו ההרים של השביל הזה"}',now(),true)
on conflict(path) do nothing;

-- Update the original published privacy text only while it still matches the
-- seeded copy. Keep editors' pending drafts, custom text and revision history.
do $$
declare
  item site_content_private.library_items%rowtype;
  chapter jsonb; chapter_index integer; changed jsonb;
  old_text text := 'הדפדפן זוכר בלשונית את התשובות לשאלון ואת המסלולים שסימנתם כדי שתוכלו להמשיך לטופס. בחשבון רשום נשמרים גם פרטי הפרופיל וההעדפות שבחרתם לשמור. האתר משתמש ב־Lovable לאחסון וב־Supabase לניהול הכניסה והחשבון.';
  new_text text := 'הדפדפן זוכר בלשונית את התשובות לשאלון ואת המסלולים שסימנתם כדי שתוכלו להמשיך לטופס. מילוי השאלון ושליחת פנייה פתוחים לכל המטיילים. הכניסה עם Google מיועדת למנהלים ולעורכים שהוזמנו. האתר משתמש ב־Lovable לאחסון וב־Supabase לניהול הגישה.';
begin
  select * into item from site_content_private.library_items where source_path='/privacy'
    and not trashed and draft=published and revision=published_revision for update;
  if not found then return; end if;
  select value, idx-1 into chapter, chapter_index
  from jsonb_array_elements(item.draft->'sections') with ordinality as s(value,idx)
  where value->>'id'='account' and value#>>'{blocks,0}'=old_text;
  if not found then return; end if;
  chapter := jsonb_set(chapter,'{blocks,0}',to_jsonb(new_text));
  if chapter->>'title'='הבחירות שלכם והאזור האישי' then
    chapter := jsonb_set(chapter,'{title}',to_jsonb('שמירת הבחירות בשאלון'::text));
  end if;
  changed := jsonb_set(item.draft,array['sections',chapter_index::text],chapter);
  update site_content_private.library_items set draft=changed, published=changed,
    revision=item.revision+1, published_revision=item.revision+1, updated_at=now() where id=item.id;
  insert into site_content_private.library_versions(item,revision,doc,action,actor)
    values(item.id,item.revision+1,changed,'publish','system');
end;
$$;
commit;
