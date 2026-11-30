begin;
create or replace function site_content_private.valid_editorial_doc(d jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare clean jsonb:='[]'; bs jsonb; s jsonb; b jsonb; k text; keys text[]; media_url text; rel jsonb:=d#>'{presentation,related}';
begin
 if jsonb_typeof(d->'sections') is distinct from 'array' then return false; end if;
 if d ? 'postKind' and coalesce(d->>'postKind','') not in ('trek','article','experience','destination','page') then return false; end if;
 if rel is not null and (jsonb_typeof(rel)<>'array' or jsonb_array_length(rel)>40 or exists(select from jsonb_array_elements(rel) x where jsonb_typeof(x)<>'string' or x#>>'{}' !~ '^/([a-z0-9-]+/)*[a-z0-9-]*$' or length(x#>>'{}')>240)) then return false; end if;
 for b in select value from jsonb_array_elements(coalesce(d#>'{presentation,gallery}','[]')) union all select d#>'{presentation,cover}' loop
   if b ? 'size' and coalesce(b->>'size','') not in ('small','medium','full') then return false; end if;
 end loop;
 for s in select value from jsonb_array_elements(d->'sections') loop
  bs:='[]';
  for b in select value from jsonb_array_elements(s->'blocks') loop
   if jsonb_typeof(b)='object' and b ? 'type' then
    k:=b->>'type';
    keys:=case k when 'image' then array['type','src','alt','caption','size'] when 'video' then array['type','src','title','transcript','size'] when 'quote' then array['type','text','credit'] when 'button' then array['type','href','label'] end;
    if keys is null or not(b ?& keys) or b-keys<>'{}' or exists(select from jsonb_each(b) f where jsonb_typeof(f.value)<>'string' or length(f.value#>>'{}')>case f.key when 'transcript' then 15000 when 'text' then 5000 when 'src' then 1800 when 'href' then 1800 else 600 end) then return false; end if;
    if k in ('image','video') and b->>'size' not in ('small','medium','full') then return false; end if;
    media_url:=coalesce(b->>'src',b->>'href','');
    if media_url<>'' and (media_url ~ '[[:space:][:cntrl:]\\]' or not(media_url ~* '^(https://[^/@?#]+([/?#]|$)|/($|[^/]))' or (k='button' and media_url ~ '^(#[a-zA-Z0-9_-]+|mailto:[^<>[:space:]]+|tel:\+?[0-9()-]+)$'))) then return false; end if;
    bs:=bs||'[""]'::jsonb;
   else bs:=bs||jsonb_build_array(b); end if;
  end loop;
  clean:=clean||jsonb_build_array(jsonb_set(s,'{blocks}',bs));
 end loop;
 return site_content_private.valid_library_doc(jsonb_set(d,'{sections}',clean));
end $$;
revoke all on function site_content_private.valid_editorial_doc(jsonb) from public,anon,authenticated;
alter table site_content_private.library_items drop constraint if exists library_valid_draft;
alter table site_content_private.library_items add constraint library_valid_draft check(site_content_private.valid_editorial_doc(draft));
alter table site_content_private.library_items drop constraint if exists library_fixed_template_path;
alter table site_content_private.library_items add constraint library_fixed_template_path check(source_path is null or not (source_path ~ '^/[^/]*$' or source_path in ('/treks/compare','/destinations/bhutan','/destinations/tibet')) or draft->>'path'=source_path);

do $$ begin
 if to_regprocedure('site_content_private.original_library_write(uuid,text,integer,text,jsonb,integer)') is null then
  alter function public.library_write(uuid,text,integer,text,jsonb,integer) rename to original_library_write;
  alter function public.original_library_write(uuid,text,integer,text,jsonb,integer) set schema site_content_private;
  alter function public.library_read(uuid) rename to original_library_read;
  alter function public.original_library_read(uuid) set schema site_content_private;
 end if;
end $$;
revoke all on function site_content_private.original_library_write(uuid,text,integer,text,jsonb,integer),site_content_private.original_library_read(uuid) from public,anon,authenticated;
create or replace function public.library_write(item_id uuid,item_kind text,expected integer,operation text,payload jsonb default null,restore_revision integer default null)
returns integer language plpgsql security definer set search_path='' as $$
declare i site_content_private.library_items; target text; d jsonb; n integer; privileged boolean:=coalesce(public.cms_access()->>'role' in ('admin','site_editor'),false);
begin
 if item_id is null or not site_content_private.library_allowed(item_kind) then raise exception 'No access' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(item_id::text,0));
 select * into i from site_content_private.library_items where id=item_id for update;
 if i.id is not null and (not site_content_private.library_allowed(i.kind) or not site_content_private.library_allowed(coalesce(i.draft->>'postKind',i.kind))) then raise exception 'No access' using errcode='42501'; end if;
 if coalesce(i.revision,0) is distinct from expected then raise exception 'Version changed' using errcode='40001'; end if;
 d:=case when operation in ('draft','publish') then payload else i.draft end;
 if operation='restore' then select doc into d from site_content_private.library_versions where item=item_id and revision=restore_revision; end if;
 target:=coalesce(d->>'postKind',case when operation='restore' then i.kind else item_kind end);
 if target not in ('page','trek','article','experience','destination') or not site_content_private.library_allowed(target) then raise exception 'No access' using errcode='42501'; end if;
 if operation in ('draft','publish','restore') and d is not null and not(case target when 'article' then d->>'path' ~ '^/knowledge/[a-z0-9-]+$' when 'trek' then d->>'path' ~ '^/treks/[a-z0-9-]+$' when 'experience' then d->>'path' ~ '^/experiences/[a-z0-9-]+$' when 'destination' then d->>'path' ~ '^/destinations/[a-z0-9-]+$' or d->>'path'='/nepal' and i.source_path='/nepal' else d->>'path' ~ '^/[^/]*$' or d->>'path'='/treks/compare' and i.source_path='/treks/compare' end) then raise exception 'Invalid address for content type' using errcode='22023'; end if;
 if i.id is not null and i.kind<>target then
  if not privileged or i.source_path ~ '^/[^/]*$' or i.source_path in ('/treks/compare','/destinations/bhutan','/destinations/tibet') then raise exception 'Fixed type' using errcode='42501'; end if;
  update site_content_private.library_versions set doc=jsonb_set(doc,'{postKind}',to_jsonb(i.kind)) where item=item_id and not(doc ? 'postKind');
  update site_content_private.library_items set kind=target where id=item_id;
 end if;
 if i.source_path in ('/accessibility','/404','/privacy') and operation in ('trash','unpublish') then raise exception 'Fixed page' using errcode='22023'; end if;
 if operation in ('draft','publish') then d:=jsonb_set(d,'{postKind}',to_jsonb(target)); end if;
 n:=site_content_private.original_library_write(item_id,target,expected,operation,d,restore_revision);
 if i.id is not null and i.kind<>target and operation<>'publish' and i.published is not null then
   update site_content_private.library_items set kind=i.kind where id=item_id;
 end if;
 if operation='publish' and i.id is not null and i.kind<>target then
  insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'library_type',d->>'path',d->>'title');
 end if;
 return n;
end $$;
create or replace function public.library_read(item_id uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; desired text;
begin
 result:=site_content_private.original_library_read(item_id);
 if item_id is null then
   return (select coalesce(jsonb_agg(r||jsonb_build_object('kind',coalesce(i.draft->>'postKind',i.kind)) order by nr),'[]') from jsonb_array_elements(result) with ordinality x(r,nr)
     join site_content_private.library_items i on i.id=(r->>'id')::uuid where site_content_private.library_allowed(coalesce(i.draft->>'postKind',i.kind)));
 end if;
 desired:=coalesce(result#>>'{doc,postKind}',result->>'kind');
 if not site_content_private.library_allowed(desired) then raise exception 'No access' using errcode='42501'; end if;
 return result||jsonb_build_object('kind',desired);
end $$;
revoke all on function public.library_write(uuid,text,integer,text,jsonb,integer),public.library_read(uuid) from public;
grant execute on function public.library_write(uuid,text,integer,text,jsonb,integer),public.library_read(uuid) to authenticated;
select site_content_private.import_library_original('page','{"title":"לא מצאנו את העמוד","summary":"יכול להיות שהכתובת השתנתה או שחלק ממנה חסר. אפשר לחזור לדף הבית או להמשיך ישר למסלולים.","sections":[],"path":"/404","fields":{"kicker":"404"},"stages":[],"extensions":[],"seo":{}}'::jsonb) where not exists(select from site_content_private.library_paths where path='/404');
select site_content_private.import_library_original('page','{"title":"הצהרת נגישות","summary":"חשוב לנו שתוכלו לקרוא על נפאל, להשוות בין מסלולים ולפנות אלינו בדרך שנוחה לכם.","sections":[{"id":"using-the-site","title":"התמצאות באתר","blocks":["בתחילת העמוד יש קישור לדילוג לתוכן. אפשר לעבור בין קישורים ושדות בטופס באמצעות מקש Tab, ולחזור לפריט הקודם בעזרת Shift ו־Tab. בתפריט הראשי אפשר לסגור תפריט פתוח בעזרת Escape.","אפשר להגדיל את הטקסט באמצעות ההגדלה של הדפדפן. מצגת התמונות בדף הבית כוללת כפתור עצירה, והאתר מתחשב בהעדפה לצמצום תנועה שהוגדרה במכשיר."]},{"id":"accessibility-help","title":"נתקלתם בקושי?","blocks":["אפשר לפנות לאוהד ולבקש עזרה בקריאת מידע, במילוי טופס או בבחירת מסלול. עוזר לצרף את כתובת העמוד, להסביר מה ניסיתם לעשות ולציין איך נוח לחזור אליכם."]}],"path":"/accessibility","fields":{"kicker":"נגישות האתר"},"stages":[],"extensions":[],"seo":{}}'::jsonb) where not exists(select from site_content_private.library_paths where path='/accessibility');
update site_content_private.library_items set draft='{"title":"מדיניות פרטיות","summary":"אפשר לקרוא על הטרקים והחוויות בלי לפתוח חשבון. כאן מוסבר אילו פרטים נשמרים כשפונים אלינו ואיך אפשר לבקש לעדכן אותם.","sections":[{"id":"requests","title":"כשמבקשים הצעה או שולחים שאלה","blocks":["כדי שאוהד יוכל לחזור אליכם, הטופס מבקש שם וטלפון. אפשר להוסיף כתובת דוא״ל. בהתאם לטופס, נשמרים גם ההודעה, מועדי הנסיעה, מספר המטיילים והמסלולים שבחרתם. אם מילאתם את שאלון ההכוונה, הבחירות שלכם יכולות להצטרף לבקשה.","הפנייה נשמרת במערכת ניהול הפניות של האתר. רק אנשי צוות שקיבלו הרשאה לטיפול בפניות יכולים לקרוא אותה. Make משמש להעברת פניות לצוות המטפל. סוג הטופס, העמוד שבו נשלח ומקור ההגעה עוזרים לנו להבין אילו תכנים עוזרים למטיילים."]},{"id":"whatsapp","title":"כשפונים בוואטסאפ","blocks":["כפתור הוואטסאפ פותח שיחה עם הודעה מוכנה. אפשר לערוך אותה לפני השליחה. הודעה שנשלחה מטופלת גם על ידי WhatsApp."]},{"id":"account","title":"הבחירות שלכם והאזור האישי","blocks":["הדפדפן זוכר בלשונית את התשובות לשאלון ואת המסלולים שסימנתם כדי שתוכלו להמשיך לטופס. בחשבון רשום נשמרים גם פרטי הפרופיל וההעדפות שבחרתם לשמור. האתר משתמש ב־Lovable לאחסון וב־Supabase לניהול הכניסה והחשבון."]},{"id":"measurement","title":"נתוני ביקור והעדפות מדידה","blocks":["נתוני השימוש הזמינים בלוח הניהול של Lovable כוללים עמודים שנצפו, מקורות הגעה, מדינות וסוגי מכשירים. כאשר Google Analytics או Meta Pixel פעילים, האתר מציע לבחור אם לאפשר את המדידה. אפשר לחזור לעמוד הזה כדי לשנות את הבחירה. כאשר מופעל אימות אנושי בטופס, Cloudflare Turnstile בודק את הבקשה בעת השליחה."]},{"id":"your-details","title":"בירור, עדכון או בקשת מחיקה","blocks":["אפשר לפנות לאוהד בעניין הפרטים שמסרתם. כדי שנוכל לאתר את הפנייה, כדאי לציין באיזה טופס השתמשתם ואיך נוח ליצור איתכם קשר."]}],"path":"/privacy","fields":{"kicker":"פרטיות באתר"},"stages":[],"extensions":[],"seo":{}}'::jsonb||jsonb_build_object('seo',draft->'seo'),published='{"title":"מדיניות פרטיות","summary":"אפשר לקרוא על הטרקים והחוויות בלי לפתוח חשבון. כאן מוסבר אילו פרטים נשמרים כשפונים אלינו ואיך אפשר לבקש לעדכן אותם.","sections":[{"id":"requests","title":"כשמבקשים הצעה או שולחים שאלה","blocks":["כדי שאוהד יוכל לחזור אליכם, הטופס מבקש שם וטלפון. אפשר להוסיף כתובת דוא״ל. בהתאם לטופס, נשמרים גם ההודעה, מועדי הנסיעה, מספר המטיילים והמסלולים שבחרתם. אם מילאתם את שאלון ההכוונה, הבחירות שלכם יכולות להצטרף לבקשה.","הפנייה נשמרת במערכת ניהול הפניות של האתר. רק אנשי צוות שקיבלו הרשאה לטיפול בפניות יכולים לקרוא אותה. Make משמש להעברת פניות לצוות המטפל. סוג הטופס, העמוד שבו נשלח ומקור ההגעה עוזרים לנו להבין אילו תכנים עוזרים למטיילים."]},{"id":"whatsapp","title":"כשפונים בוואטסאפ","blocks":["כפתור הוואטסאפ פותח שיחה עם הודעה מוכנה. אפשר לערוך אותה לפני השליחה. הודעה שנשלחה מטופלת גם על ידי WhatsApp."]},{"id":"account","title":"הבחירות שלכם והאזור האישי","blocks":["הדפדפן זוכר בלשונית את התשובות לשאלון ואת המסלולים שסימנתם כדי שתוכלו להמשיך לטופס. בחשבון רשום נשמרים גם פרטי הפרופיל וההעדפות שבחרתם לשמור. האתר משתמש ב־Lovable לאחסון וב־Supabase לניהול הכניסה והחשבון."]},{"id":"measurement","title":"נתוני ביקור והעדפות מדידה","blocks":["נתוני השימוש הזמינים בלוח הניהול של Lovable כוללים עמודים שנצפו, מקורות הגעה, מדינות וסוגי מכשירים. כאשר Google Analytics או Meta Pixel פעילים, האתר מציע לבחור אם לאפשר את המדידה. אפשר לחזור לעמוד הזה כדי לשנות את הבחירה. כאשר מופעל אימות אנושי בטופס, Cloudflare Turnstile בודק את הבקשה בעת השליחה."]},{"id":"your-details","title":"בירור, עדכון או בקשת מחיקה","blocks":["אפשר לפנות לאוהד בעניין הפרטים שמסרתם. כדי שנוכל לאתר את הפנייה, כדאי לציין באיזה טופס השתמשתם ואיך נוח ליצור איתכם קשר."]}],"path":"/privacy","fields":{"kicker":"פרטיות באתר"},"stages":[],"extensions":[],"seo":{}}'::jsonb||jsonb_build_object('seo',published->'seo') where source_path='/privacy' and revision=1 and published_revision=1 and jsonb_array_length(draft->'sections')=0;
update site_content_private.library_versions v set doc=i.draft from site_content_private.library_items i where i.source_path='/privacy' and i.revision=1 and i.published_revision=1 and v.item=i.id and v.revision=1 and v.action='original';
select site_content_private.import_library_original('page','{"title":"מדיניות פרטיות","summary":"אפשר לקרוא על הטרקים והחוויות בלי לפתוח חשבון. כאן מוסבר אילו פרטים נשמרים כשפונים אלינו ואיך אפשר לבקש לעדכן אותם.","sections":[{"id":"requests","title":"כשמבקשים הצעה או שולחים שאלה","blocks":["כדי שאוהד יוכל לחזור אליכם, הטופס מבקש שם וטלפון. אפשר להוסיף כתובת דוא״ל. בהתאם לטופס, נשמרים גם ההודעה, מועדי הנסיעה, מספר המטיילים והמסלולים שבחרתם. אם מילאתם את שאלון ההכוונה, הבחירות שלכם יכולות להצטרף לבקשה.","הפנייה נשמרת במערכת ניהול הפניות של האתר. רק אנשי צוות שקיבלו הרשאה לטיפול בפניות יכולים לקרוא אותה. Make משמש להעברת פניות לצוות המטפל. סוג הטופס, העמוד שבו נשלח ומקור ההגעה עוזרים לנו להבין אילו תכנים עוזרים למטיילים."]},{"id":"whatsapp","title":"כשפונים בוואטסאפ","blocks":["כפתור הוואטסאפ פותח שיחה עם הודעה מוכנה. אפשר לערוך אותה לפני השליחה. הודעה שנשלחה מטופלת גם על ידי WhatsApp."]},{"id":"account","title":"הבחירות שלכם והאזור האישי","blocks":["הדפדפן זוכר בלשונית את התשובות לשאלון ואת המסלולים שסימנתם כדי שתוכלו להמשיך לטופס. בחשבון רשום נשמרים גם פרטי הפרופיל וההעדפות שבחרתם לשמור. האתר משתמש ב־Lovable לאחסון וב־Supabase לניהול הכניסה והחשבון."]},{"id":"measurement","title":"נתוני ביקור והעדפות מדידה","blocks":["נתוני השימוש הזמינים בלוח הניהול של Lovable כוללים עמודים שנצפו, מקורות הגעה, מדינות וסוגי מכשירים. כאשר Google Analytics או Meta Pixel פעילים, האתר מציע לבחור אם לאפשר את המדידה. אפשר לחזור לעמוד הזה כדי לשנות את הבחירה. כאשר מופעל אימות אנושי בטופס, Cloudflare Turnstile בודק את הבקשה בעת השליחה."]},{"id":"your-details","title":"בירור, עדכון או בקשת מחיקה","blocks":["אפשר לפנות לאוהד בעניין הפרטים שמסרתם. כדי שנוכל לאתר את הפנייה, כדאי לציין באיזה טופס השתמשתם ואיך נוח ליצור איתכם קשר."]}],"path":"/privacy","fields":{"kicker":"פרטיות באתר"},"stages":[],"extensions":[],"seo":{}}'::jsonb) where not exists(select from site_content_private.library_paths where path='/privacy');
create or replace function site_content_private.visual_scopes(i site_content_private.library_items, content_kind text)
returns text[] language sql stable set search_path='' as $$
 select array['page:'||i.id,'part:header','part:menu','part:footer',
 'card:article','card:related-trek','card:trek','card:experience','card:destination','card:destination-menu-link','card:trek-link'] ||
 case when content_kind<>'page' then array['template:'||content_kind] else array[]::text[] end;
$$;
create or replace function site_content_private.visual_scopes(i site_content_private.library_items) returns text[] language sql stable set search_path='' as $$ select site_content_private.visual_scopes(i,coalesce(i.draft->>'postKind',i.kind)) $$;
revoke all on function site_content_private.visual_scopes(site_content_private.library_items,text) from public,anon,authenticated;
create or replace function public.visual_public(address text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',i.id,'source',i.source_path,'kind',i.kind,'layers',
   (select coalesce(jsonb_object_agg(scope,published),'{}'::jsonb) from site_content_private.visual_docs
    where scope=any(site_content_private.visual_scopes(i,i.kind)) and published is not null and published<>'[]'::jsonb))
 from site_content_private.library_paths p join site_content_private.library_items i on p.item=i.id
 where p.path=address and not i.trashed and i.published->>'path'=address;
$$;
notify pgrst,'reload schema';
commit;
