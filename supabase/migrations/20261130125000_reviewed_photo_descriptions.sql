-- Update only built-in metadata fields that still contain the original description.
with corrections(path, field, previous, replacement) as (values
  ('/__l5e/assets-v1/0bd9f9a7-0559-4c28-9ccc-a8a8568eb1be/nepal-annapurna-daylight.webp', 'alt', 'פסגת אנאפורנה המוארת ושביל מושלג עם מטיילים בנפאל', 'מטיילים עולים בשביל סלעי מתחת לפסגות המושלגות של אנאפורנה'),
  ('/__l5e/assets-v1/1f42a8b0-df0f-4e58-a13f-aeaf43c3d150/ohad-coffee-wide.jpg', 'alt', 'אוהד הרץ מול פסגות ההימלאיה בנפאל', 'אוהד הרץ מחזיק כוס אדומה בהפסקה בין העצים'),
  ('/__l5e/assets-v1/1f42a8b0-df0f-4e58-a13f-aeaf43c3d150/ohad-coffee-wide.jpg', 'title', 'אוהד מול הרי ההימלאיה', 'אוהד בהפסקה ביער'),
  ('/media/site/gallery/acircuit-2.jpg', 'alt', 'כפר גבוה בסגנון טיבטי במדבר גבוה, פסגות מושלגות מעליו', 'שביל לרגלי מצוק בהיר לצד שורת מבנים לבנים'),
  ('/media/site/gallery/acircuit-2.jpg', 'caption', 'כפר גבוה סביב מאנאנג', 'השביל מתחת למצוק'),
  ('/media/site/gallery/acircuit-2.jpg', 'title', 'כפר גבוה סביב מאנאנג', 'השביל מתחת למצוק'),
  ('/media/site/gallery/acircuit-3.jpg', 'alt', 'מטיילים חוצים מעבר הרים גבוה ומושלג בבוקר', 'מטיילים חוצים גשר תלוי מעל ערוץ ירוק לצד טרסות מעובדות'),
  ('/media/site/gallery/acircuit-3.jpg', 'caption', 'יום המעבר בתורונג לה', 'גשר תלוי בין הטרסות'),
  ('/media/site/gallery/acircuit-3.jpg', 'title', 'יום המעבר בתורונג לה', 'גשר תלוי בין הטרסות'),
  ('/media/site/gallery/annapurna-1.jpg', 'alt', 'מטיילים במחנה הבסיס של אנאפורנה מול קיר הפסגה באור בוקר', 'מבני מחנה הבסיס של אנאפורנה על השלג, למרגלות רכס מואר'),
  ('/media/site/gallery/everest-2.jpg', 'alt', 'מונסטרי בודהיסטי על רכס גבוה מול הר מושלג חד', 'בתי אבן בכפר בעמק, כשפסגות מושלגות מתנשאות מאחוריהם'),
  ('/media/site/gallery/everest-2.jpg', 'caption', 'מונסטרי מול ההרים', 'בתי הכפר מול ההרים'),
  ('/media/site/gallery/everest-2.jpg', 'title', 'מונסטרי מול ההרים', 'בתי הכפר מול ההרים'),
  ('/media/site/gallery/everest-3.jpg', 'alt', 'שביל אבנים עולה בגובה בין גלעדי אבן ודגלי תפילה', 'גשר תלוי עטור דגלי תפילה חוצה עמק בין פסגות מושלגות'),
  ('/media/site/gallery/everest-3.jpg', 'caption', 'השביל בגובה', 'הגשר מעל העמק'),
  ('/media/site/gallery/everest-3.jpg', 'title', 'השביל בגובה', 'הגשר מעל העמק'),
  ('/media/site/gallery/langtang-1.jpg', 'alt', 'עמק לנגטנג הגבוה מכוסה שלג, מדרונות ופסגות בקצה העמק', 'בתי כפר בעמק לנגטנג, בין מדרונות הרים ופסגות מושלגות'),
  ('/media/site/gallery/langtang-3.jpg', 'alt', 'קרחון וקירות סלע מושלגים מעל מרעה גבוה עם יאקים', 'קרחון בעמק בין מדרונות סלע חשופים ופסגות באור אחרון'),
  ('/media/site/gallery/manaslu-1.jpg', 'alt', 'פסגה מושלגת גבוהה מעל עמק נהר ירוק ועמוק בהימלאיה', 'פסגות מושלגות בין העננים מעל עמק סלעי במסלול מנסלו'),
  ('/media/site/gallery/mardi-1.jpg', 'alt', 'מאצ׳אפוצ׳רה, פסגת הזנב־דג החדה, מעל רכסים מיוערים', 'הפסגה המחודדת של מאצ׳אפוצ׳רה מעל שלוחות סלע בהירות'),
  ('/media/site/gallery/yoga-rest-1.jpg', 'alt', 'מרפסת בית תה פשוט בהרים, שולחנות עץ ונוף פתוח', 'שביל לצד בית הארחה בהרים ושלט המכוון למטיילים'),
  ('/media/site/gallery/yoga-rest-1.jpg', 'caption', 'בוקר על המרפסת', 'בית הארחה על השביל'),
  ('/media/site/gallery/yoga-rest-1.jpg', 'title', 'בוקר על המרפסת', 'בית הארחה על השביל'),
  ('/media/site/valley-golden.jpg', 'alt', 'עמק בהימלאיה באור זהוב', 'ענן זהוב מעל פסגה מושלגת בהימלאיה'),
  ('/media/site/valley-golden.jpg', 'title', 'עמק בהימלאיה באור זהוב', 'ענן זהוב מעל פסגה מושלגת בהימלאיה')
), changes as (
  select a.path, jsonb_object_agg(c.field, c.replacement) as patch
  from site_content_private.media_assets a join corrections c on c.path = a.path
  where a.builtin and a.meta->>c.field = c.previous
  group by a.path
)
update site_content_private.media_assets a
set meta = a.meta || changes.patch, revision = a.revision + 1, updated = now()
from changes where a.path = changes.path;
