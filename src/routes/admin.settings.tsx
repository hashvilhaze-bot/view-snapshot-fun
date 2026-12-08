import { createFileRoute } from "@tanstack/react-router";
import { usePermissions } from "@/lib/team";
import { MediaUpload } from "@/components/admin/media-upload";
import { SiteControlPanel } from "@/components/admin/site-control-panel";
import {
  brandSchema,
  siteName,
  defaultHomeTitle,
  defaultHomeDescription,
} from "@/lib/site-controls";
import { logoUrl, symbolUrl } from "@/lib/brand-assets";
import { heroPhotos } from "@/lib/home-hero-photos";

export const Route = createFileRoute("/admin/settings")({ component: SiteSettings });
function SiteSettings() {
  const access = usePermissions();
  return (
    <>
      <BrandSettings />
      {access.role === "admin" && <RecoverySettings />}
    </>
  );
}

function BrandSettings() {
  return (
    <SiteControlPanel
      section="site_brand"
      title="הגדרות האתר"
      intro="כאן קובעים איך האתר מזוהה בדפדפן, בתפריטים ובשיתוף קישור. הגדרות SEO שנשמרו לעמוד מקבלות עדיפות."
      schema={brandSchema}
      button="שמירת הגדרות האתר"
    >
      {(v, change, busy) => (
        <>
          <section className="control-card">
            <h3>שם ותיאור</h3>
            <label>
              שם האתר
              <input
                maxLength={80}
                value={v.name ?? ""}
                placeholder={siteName}
                onChange={(e) => change({ ...v, name: e.target.value })}
              />
            </label>
            <label>
              כותרת דף הבית בדפדפן
              <input
                maxLength={160}
                value={v.title ?? ""}
                placeholder={defaultHomeTitle}
                onChange={(e) => change({ ...v, title: e.target.value })}
              />
            </label>
            <label>
              תיאור האתר
              <textarea
                rows={3}
                maxLength={500}
                value={v.description ?? ""}
                placeholder={defaultHomeDescription}
                onChange={(e) => change({ ...v, description: e.target.value })}
              />
              <small>מופיע בפוטר ומשמש כתיאור ברירת המחדל של דף הבית בחיפוש.</small>
            </label>
          </section>
          <section className="control-card">
            <h3>תמונות האתר</h3>
            {(
              [
                ["logo", "לוגו האתר", logoUrl],
                ["icon", "סמל בלשונית הדפדפן", symbolUrl],
                ["share", "תמונת ברירת מחדל לשיתוף", heroPhotos[0].src],
              ] as const
            ).map(([key, label, fallback]) => (
              <div key={key} className="control-asset">
                <img src={v[key] || fallback} alt={label} />
                <div>
                  <h4>{label}</h4>
                  <MediaUpload
                    use="image"
                    share={key === "share"}
                    activity={busy}
                    apply={(url) => change({ ...v, [key]: url })}
                  />
                  {v[key] && (
                    <button
                      type="button"
                      className="ve-link"
                      onClick={() => change({ ...v, [key]: "" })}
                    >
                      חזרה לתמונת ברירת המחדל
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </SiteControlPanel>
  );
}

function RecoverySettings() {
  return (
    <section className="ops ops-panel admin-recovery" aria-labelledby="recovery-title">
      <h2 className="p-h3" id="recovery-title">
        גיבויים ושחזור
      </h2>
      <p>
        <strong>שינוי בעמוד אחד?</strong> פתחו את העמוד בספריית התוכן ובחרו ״שחזור גרסה קודמת״.
        תוכלו לבדוק את הטיוטה לפני הפרסום.
      </p>
      <p>
        <strong>שחזור תוכן ופניות בכל האתר.</strong> ב־Lovable פתחו <bdi>Manage → Backups</bdi>{" "}
        ובחרו תאריך. שעות הגיבוי מוצגות ב־UTC. השחזור מחליף את כל מסד הנתונים, כולל לידים שנוספו
        מאז. לפני שחזור אפשר לייצא את המצב הנוכחי דרך <bdi>Manage → Settings → Export data</bdi>.
      </p>
      <p>
        קובצי תמונות וסרטונים שמורים בנפרד ב־Storage. גרסאות הקוד שמורות ב־GitHub. אחרי שחזור בודקים
        גם כניסה לניהול, טפסים ושליחת מייל.
      </p>
      <div className="admin-actions">
        <a
          href="https://lovable.dev/projects/31592ec4-b87a-4f6d-acb6-2d8aac792a46?view=more&amp;subview=database"
          target="_blank"
          rel="noopener noreferrer"
        >
          פתיחת מסד הנתונים ב־Lovable ↗
        </a>
        <a
          href="https://docs.lovable.dev/features/database-backups"
          target="_blank"
          rel="noopener noreferrer"
        >
          מדריך הגיבוי והשחזור ↗
        </a>
      </div>
    </section>
  );
}
