-- Revise the seeded statement only when its original sections are still in use.
-- Keep editorial changes, unpublished drafts and revision history intact.
with revised as (
  update site_content_private.library_items
  set draft = jsonb_set(draft, '{sections}', content.sections),
      published = jsonb_set(published, '{sections}', content.sections),
      revision = revision + 1, published_revision = revision + 1, updated_at = now()
  from (values ($statement$[{"id":"using-the-site","title":"התמצאות באתר","blocks":["בתחילת העמוד יש קישור לדילוג לתוכן. אפשר לעבור בין קישורים ושדות בטופס באמצעות מקש Tab, ולחזור לפריט הקודם בעזרת Shift ו־Tab. בתפריט הראשי אפשר לסגור תפריט פתוח בעזרת Escape.","אפשר להגדיל את הטקסט באמצעות ההגדלה של הדפדפן. מצגת התמונות בדף הבית כוללת כפתור עצירה, והאתר מתחשב בהעדפה לצמצום תנועה שהוגדרה במכשיר."]},{"id":"accessibility-review","title":"הבדיקה וההתאמות באתר","blocks":["אנחנו פועלים להנגשת האתר לפי תקן ישראלי 5568 חלק 1, ברמה AA, המבוסס על הנחיות WCAG 2.0.","בבדיקה של גרסת האתר ב־Chrome בדקנו בין היתר ניווט במקלדת, התמצאות בכותרות, טפסים והגדלה ל־200%. בדקנו גם איזה מידע הדפדפן מעביר לטכנולוגיות מסייעות. בדיקת הקראה בפועל בקורא מסך עדיין נדרשת.","אפשר להתחבר לחשבון באמצעות Google. אם נתקלתם בקושי בכניסה או באימות טופס, אפשר לפנות ישירות לאוהד ולקבל עזרה."]},{"id":"accessibility-help","title":"נתקלתם בקושי?","blocks":["אפשר לפנות לאוהד ולבקש עזרה בקריאת מידע, במילוי טופס או בבחירת מסלול. עוזר לצרף את כתובת העמוד, להסביר מה ניסיתם לעשות ולציין איך נוח לחזור אליכם.","אין קבלת קהל במקום פיזי. אוהד הרץ מטפל בפניות נגישות בטלפון, בוואטסאפ באותו מספר ובדוא״ל.","ההצהרה עודכנה ב־30 בנובמבר 2026."]}]$statement$::jsonb)) as content(sections)
  where source_path = '/accessibility' and not trashed and revision = published_revision
    and draft = published and draft->'sections' = $original$[{"id":"using-the-site","title":"התמצאות באתר","blocks":["בתחילת העמוד יש קישור לדילוג לתוכן. אפשר לעבור בין קישורים ושדות בטופס באמצעות מקש Tab, ולחזור לפריט הקודם בעזרת Shift ו־Tab. בתפריט הראשי אפשר לסגור תפריט פתוח בעזרת Escape.","אפשר להגדיל את הטקסט באמצעות ההגדלה של הדפדפן. מצגת התמונות בדף הבית כוללת כפתור עצירה, והאתר מתחשב בהעדפה לצמצום תנועה שהוגדרה במכשיר."]},{"id":"accessibility-help","title":"נתקלתם בקושי?","blocks":["אפשר לפנות לאוהד ולבקש עזרה בקריאת מידע, במילוי טופס או בבחירת מסלול. עוזר לצרף את כתובת העמוד, להסביר מה ניסיתם לעשות ולציין איך נוח לחזור אליכם."]}]$original$::jsonb
  returning id, revision, draft
)
insert into site_content_private.library_versions(item, revision, doc, action, actor)
select id, revision, draft, 'publish', 'system' from revised;
