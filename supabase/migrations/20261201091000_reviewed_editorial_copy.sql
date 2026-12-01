-- Patch only matching original fields; keep custom copy, pending drafts and previous revisions.
begin;
create temporary table reviewed_copy (path text, keys text[], previous text, replacement text) on commit drop;
insert into reviewed_copy values
  ('/treks/everest-base-camp', array['fields','highlights']::text[], 'הגשרים לאורך הנהר מובילים אל העלייה לנאמצ׳ה.
בטנגבוצ׳ה עוברים ליד המנזר, מול ההרים.
ליד בסיס האוורסט הולכים לצד קרחון הקומבו; קלה פאטאר הוא תצפית נוספת שאפשר לבחור.', 'הגשרים לאורך הנהר מובילים אל העלייה לנאמצ׳ה.
בטנגבוצ׳ה עוברים ליד המנזר, מול ההרים.
ליד בסיס האוורסט הולכים לצד קרחון הקומבו. אפשר לעלות לקלה פאטאר לתצפית נוספת.'),
  ('/treks/annapurna-base-camp', array['summary']::text[], 'שבעה ימי הליכה אל אגן אנאפורנה ובחזרה, עם לינות שעולות בהדרגה לאורך העמק. מדרגות האבן הן חלק משמעותי מהדרך.', 'שבעה ימי הליכה אל אגן אנפורנה ובחזרה, עם לינות שעולות בהדרגה לאורך העמק. מדרגות האבן הן חלק משמעותי מהדרך.'),
  ('/treks/annapurna-base-camp', array['fields','altitude']::text[], '4,130 מ׳ בבסיס אנאפורנה', '4,130 מ׳ בבסיס אנפורנה'),
  ('/treks/annapurna-base-camp', array['fields','difference']::text[], 'אפשר לפרוס את ההליכה על 7–10 ימים. החלוקה הנינוחה כאן כוללת תשעה ימי הליכה ולינה בבסיס מאצ׳אפוצ׳רה לפני ההגעה לבסיס אנאפורנה. הנסיעות משתלבות בימי ההתחלה והסיום.', 'אפשר לפרוס את ההליכה על 7–10 ימים. החלוקה הנינוחה כאן כוללת תשעה ימי הליכה ולינה בבסיס מאצ׳אפוצ׳רה לפני ההגעה לבסיס אנפורנה. הנסיעות משתלבות בימי ההתחלה והסיום.'),
  ('/treks/annapurna-base-camp', array['fields','highlights']::text[], 'הדרך משלבת יער ומדרגות אבן בין בתי התה.
עוברים בבסיס מאצ׳אפוצ׳רה לפני הכניסה לאגן אנאפורנה.
החזרה יכולה לעבור באזור ג׳ינו והמעיינות.', 'הדרך משלבת יער ומדרגות אבן בין בתי התה.
עוברים בבסיס מאצ׳אפוצ׳רה לפני הכניסה לאגן אנפורנה.
החזרה יכולה לעבור באזור ג׳ינו והמעיינות.'),
  ('/treks/annapurna-base-camp', array['fields','insight']::text[], 'מגיעים לבסיס בגובה 4,130 מטר. זו הליכה אל האגן שמתחת לפסגות, לא טיפוס לאנאפורנה.', 'מגיעים לבסיס בגובה 4,130 מטר. זו הליכה אל האגן שמתחת לפסגות, לא טיפוס לאנפורנה.'),
  ('/treks/annapurna-base-camp', array['stages','4','story']::text[], 'הנוף נפתח מול מאצ׳אפוצ׳רה. נשארים ללינה לפני ההמשך לבסיס אנאפורנה.', 'הנוף נפתח מול מאצ׳אפוצ׳רה. נשארים ללינה לפני ההמשך לבסיס אנפורנה.'),
  ('/treks/annapurna-base-camp', array['stages','5','end']::text[], 'בסיס אנאפורנה', 'בסיס אנפורנה'),
  ('/treks/annapurna-base-camp', array['stages','6','start']::text[], 'בסיס אנאפורנה', 'בסיס אנפורנה'),
  ('/treks/khopra-danda', array['summary']::text[], 'עולים מכפרי אזור אנאפורנה דרך יער ותחנות לינה אל רכס קופרה דנדה. הדרך חוזרת דרך סוואנטה וגורפאני, עם תצפית בפון היל לקראת הסיום.', 'עולים מכפרי אזור אנפורנה דרך יער ותחנות לינה אל רכס קופרה דנדה. הדרך חוזרת דרך סוואנטה וגורפאני, עם תצפית בפון היל לקראת הסיום.'),
  ('/treks/poon-hill', array['fields','highlights']::text[], 'ביום השני מטפסים במדרגות האבן של אולרי, בין הטרסות והבתים.
הדרך לגורפאני עוברת ביער רודודנדרון.
מפון היל רואים את רכסי אנאפורנה ודהאולאגירי, ואז חוזרים לארוחת בוקר בכפר.', 'ביום השני מטפסים במדרגות האבן של אולרי, בין הטרסות והבתים.
הדרך לגורפאני עוברת ביער רודודנדרון.
מפון היל רואים את רכסי אנפורנה ודהאולאגירי, ואז חוזרים לארוחת בוקר בכפר.'),
  ('/knowledge/nepal-close-up', array['sections','1','blocks','0']::text[], 'בצפון נפאל מתנשאות כמה מהפסגות המפורסמות בעולם: האוורסט, האנפורנה, מנאסלו, לוצה וקנצ''נג''ונגה. מדרום להן משתרעים רכסים נמוכים יותר, עמקים פוריים, גבעות מיוערות ומישורי הטראי החמים, הנושקים להודו.', 'בצפון נפאל מתנשאות כמה מהפסגות המפורסמות בעולם: האוורסט, האנפורנה, מנסלו, לוצה וקנצ''נג''ונגה. מדרום להן משתרעים רכסים נמוכים יותר, עמקים פוריים, גבעות מיוערות ומישורי הטראי החמים, הנושקים להודו.'),
  ('/knowledge/himalayas', array['sections','3','blocks','2']::text[], 'שמונה מתוך ארבע־עשרה הפסגות בעולם שגובהן עולה על 8,000 מטרים נמצאות בנפאל או לאורך גבולותיה. ביניהן האוורסט, ההר הגבוה בעולם, האנפורנה, המנאסלו, הדאולגירי והקנצ''נג''ונגה.', 'שמונה מתוך ארבע־עשרה הפסגות בעולם שגובהן עולה על 8,000 מטרים נמצאות בנפאל או לאורך גבולותיה. ביניהן האוורסט, ההר הגבוה בעולם, האנפורנה, המנסלו, הדאולגירי והקנצ''נג''ונגה.'),
  ('/knowledge/altitude', array['sections','0','blocks','2']::text[], 'לכן מסלול גבוה כמו מנאסלו דורש יותר ימים ממסלול נמוך באותו מספר קילומטרים.', 'לכן מסלול גבוה כמו מנסלו דורש יותר ימים ממסלול נמוך באותו מספר קילומטרים.'),
  ('/knowledge/lodges-permits', array['fields','quickAnswer']::text[], 'בשבילים המרכזיים ישנים בבתי תה — חדר פשוט וארוחות חמות, בלי אוהל. אזורים מוגבלים כמו מנאסלו דורשים היתר מיוחד ומדריך מוסמך.', 'בשבילים המרכזיים ישנים בבתי תה — חדר פשוט וארוחות חמות, בלי אוהל. אזורים מוגבלים כמו מנסלו דורשים היתר מיוחד ומדריך מוסמך.'),
  ('/knowledge/lodges-permits', array['sections','0','blocks','1']::text[], 'מנאסלו והמסלולים המרוחקים בסיסיים יותר, ורמת הלינה משתנה מכפר לכפר.', 'מנסלו והמסלולים המרוחקים בסיסיים יותר, ורמת הלינה משתנה מכפר לכפר.'),
  ('/knowledge/lodges-permits', array['sections','0','blocks','2']::text[], 'מנאסלו ואזורים מוגבלים אחרים דורשים היתר מיוחד ומדריך מוסמך, ואי אפשר לעשות אותם באופן עצמאי.', 'מנסלו ואזורים מוגבלים אחרים דורשים היתר מיוחד ומדריך מוסמך, ואי אפשר לעשות אותם באופן עצמאי.'),
  ('/knowledge/manaslu-vs-annapurna', array['title']::text[], 'מנאסלו מול אנאפורנה', 'מנסלו מול אנפורנה'),
  ('/knowledge/manaslu-vs-annapurna', array['summary']::text[], 'אותו הר גדול, שתי חוויות שונות לגמרי: שקט ואורך מול נגישות ופסגות מסביב.', 'בסובב מנסלו הולכים מכפר לכפר וחוצים מעבר הרים גבוה. במסלול לבסיס אנפורנה עולים דרך היער אל אגן מוקף פסגות.'),
  ('/knowledge/manaslu-vs-annapurna', array['sections','0','blocks','0']::text[], 'מנאסלו ואנאפורנה בייס קמפ מוצגים לעיתים כשתי גרסאות של אותו דבר, והם באמת שונים.', 'מנסלו ואנפורנה בייס קמפ מוצגים לעיתים כשתי גרסאות של אותו דבר, והם באמת שונים.'),
  ('/knowledge/manaslu-vs-annapurna', array['sections','0','blocks','1']::text[], 'מנאסלו סירקיט הוא הקפה של הר: מתחילים בעמק נהר חם, עולים דרך כפרים בעלי תרבות טיבטית, וחוצים את לארקיה לה בגובה 5,106 מטר. זה מסלול של 12–16 ימים, והוא אזור מוגבל — נדרשים היתר מיוחד ומדריך מוסמך, ואי אפשר ללכת בו לבד. בגלל זה הוא שקט.', 'מנסלו סירקיט הוא הקפה של הר: מתחילים בעמק נהר חם, עולים דרך כפרים בעלי תרבות טיבטית, וחוצים את לארקיה לה בגובה 5,106 מטר. זה מסלול של 12–16 ימים, והוא אזור מוגבל — נדרשים היתר מיוחד ומדריך מוסמך, ואי אפשר ללכת בו לבד. בגלל זה הוא שקט.'),
  ('/knowledge/manaslu-vs-annapurna', array['sections','0','blocks','2']::text[], 'אנאפורנה בייס קמפ הוא כניסה אל תוך אגן: מטפסים ביערות ובמדרגות אבן ומגיעים לנקודה אחת שמוקפת פסגות, בגובה 4,130 מטר. שבעה עד עשרה ימים, בלי היתר של אזור מוגבל, ועם יותר אנשים על השביל בעונה.', 'אנפורנה בייס קמפ הוא כניסה אל תוך אגן: מטפסים ביערות ובמדרגות אבן ומגיעים לנקודה אחת שמוקפת פסגות, בגובה 4,130 מטר. שבעה עד עשרה ימים, בלי היתר של אזור מוגבל, ועם יותר אנשים על השביל בעונה.'),
  ('/knowledge/manaslu-vs-annapurna', array['sections','0','blocks','3']::text[], 'מי שיש לו שבוע וחצי ורוצה להיות בתוך ההרים יבחר בדרך כלל באנאפורנה. מי שיש לו יותר זמן ומחפש שקט, גובה וכפרים שנראים אחרת — מנאסלו.', 'מי שיש לו שבוע וחצי ורוצה להיות בתוך ההרים יבחר בדרך כלל באנפורנה. מי שיש לו יותר זמן ומחפש שקט, גובה וכפרים שנראים אחרת — מנסלו.'),
  ('/knowledge/manaslu-vs-annapurna', array['sections','0','blocks','4']::text[], 'יש גם הבדל בנוחות: הלינה במנאסלו בסיסית יותר ומשתנה מכפר לכפר.', 'יש גם הבדל בנוחות: הלינה במנסלו בסיסית יותר ומשתנה מכפר לכפר.'),
  ('/experiences/pokhara', array['sections','0','blocks','0']::text[], 'נקודת פתיחה או סיום טבעית לטרקים באזור אנאפורנה.', 'נקודת פתיחה או סיום טבעית לטרקים באזור אנפורנה.');
do $$
declare row_data record; correction record; doc jsonb; next_revision integer;
begin
  for row_data in select i.* from site_content_private.library_items i
    where not i.trashed and i.published = i.draft and i.published_revision = i.revision
      and exists (select from reviewed_copy c where c.path = i.source_path)
    for update loop
    doc := row_data.draft;
    for correction in select * from reviewed_copy where path = row_data.source_path loop
      if doc #>> correction.keys = correction.previous then
        doc := jsonb_set(doc, correction.keys, to_jsonb(correction.replacement), false);
      end if;
    end loop;
    if doc <> row_data.draft then
      next_revision := row_data.revision + 1;
      update site_content_private.library_items set draft=doc, published=doc,
        revision=next_revision, published_revision=next_revision, updated_at=now() where id=row_data.id;
      insert into site_content_private.library_versions(item,revision,doc,action,actor)
        values(row_data.id,next_revision,doc,'publish','system');
    end if;
  end loop;
end $$;
update site_content_private.page_settings set config = jsonb_set(config, '{description}', to_jsonb('בסובב מנסלו הולכים מכפר לכפר וחוצים מעבר הרים גבוה. במסלול לבסיס אנפורנה עולים דרך היער אל אגן מוקף פסגות.'::text)), version = version+1
where path='/knowledge/manaslu-vs-annapurna' and config->>'description'='אותו הר גדול, שתי חוויות שונות לגמרי: שקט ואורך מול נגישות ופסגות מסביב.';
with edits as (
  select path,jsonb_object_agg(k, replace(replace(meta->>k,'אנאפורנה','אנפורנה'),'מנאסלו','מנסלו')) as changes
  from site_content_private.media_assets cross join unnest(array['title','caption','alt','description']) k
  where builtin and (meta->>k like '%אנאפורנה%' or meta->>k like '%מנאסלו%')
  group by path
)
update site_content_private.media_assets a set meta=a.meta||e.changes, revision=revision+1, updated=now()
from edits e where a.path=e.path;
commit;
