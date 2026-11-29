import { createFileRoute } from "@tanstack/react-router";
import { MediaUpload } from "@/components/admin/media-upload";
import { SiteControlPanel } from "@/components/admin/site-control-panel";
import {
  brandSchema,
  siteName,
  defaultHomeTitle,
  defaultHomeDescription,
} from "@/lib/site-controls";
import logo from "@/assets/hashvil-haze-logo.png.asset.json";
import { heroPhotos } from "@/lib/home-hero-photos";

export const Route = createFileRoute("/admin/settings")({ component: SiteSettings });
function SiteSettings() {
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
                ["logo", "לוגו האתר", logo.url],
                ["icon", "סמל בלשונית הדפדפן", "/favicon.png"],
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
