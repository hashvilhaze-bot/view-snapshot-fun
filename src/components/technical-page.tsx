import data from "@/lib/technical-pages.json";
import { CONTACT_EMAIL, CONTACT_PHONE, whatsappHref } from "@/lib/leads";
import type { LibraryDoc } from "@/lib/library";
import { LibrarySections } from "./library-sections";
import { PageHeroMarkup } from "./page";
export function TechnicalPage({
  path,
  doc,
}: {
  path: keyof typeof data;
  doc?: LibraryDoc | undefined;
}) {
  const base = data[path],
    missing = path === "/404";
  const accessibilityContact =
    path === "/accessibility" ? whatsappHref("שלום אוהד, רציתי לפנות בנושא נגישות האתר.") : null;
  return (
    <>
      <PageHeroMarkup
        title={doc?.title ?? base.title}
        kicker={doc?.fields["kicker"] ?? base.kicker}
        lead={doc?.summary ?? base.summary}
        managed={false}
        item={doc ? { kind: "page", doc } : null}
        actions={
          missing ? (
            <>
              <a className="p-btn p-btn-primary" href="/">
                לדף הבית
              </a>
              <a className="p-link" href="/treks">
                לכל הטרקים
              </a>
            </>
          ) : undefined
        }
      />
      <LibrarySections sections={doc?.sections ?? base.sections} />
      {path === "/accessibility" && (
        <section className="site-frame site-reading inner-section">
          <h2 className="p-h2">איך להתאים את התצוגה</h2>
          <p>
            כפתור ״נגישות״ פותח סרגל שבו אפשר להגדיל את הכתב, לרווח את הטקסט, להגביר את הניגודיות
            בזמן הקריאה, לסמן קישורים בקו ולהפחית תנועה. אפשר להגיע לכפתור גם בעזרת מקש Tab. מקש
            Escape סוגר את הסרגל ומחזיר את המיקוד לכפתור.
          </p>
          <p>
            הבחירות נשמרות בדפדפן כששמירה מקומית זמינה. ״איפוס ההתאמות״ מחזיר את תצוגת האתר לברירת
            המחדל. אפשר להשתמש בהגדלה של הדפדפן בכל עת, והאתר מכבד את הגדרת הפחתת התנועה של המכשיר.
          </p>
        </section>
      )}
      {!missing && (
        <section className="site-frame site-reading inner-section">
          <h2 className="p-h2">
            {path === "/accessibility" ? "פניות בנושא נגישות לאוהד הרץ" : "דברו איתי"}
          </h2>
          <p>
            <a className="p-link" href={"mailto:" + CONTACT_EMAIL}>
              דוא״ל <bdi>{CONTACT_EMAIL}</bdi>
            </a>{" "}
            ·{" "}
            <a className="p-link" href={"tel:" + CONTACT_PHONE}>
              טלפון <bdi>{CONTACT_PHONE}</bdi>
            </a>
            {accessibilityContact && (
              <>
                {" "}
                ·{" "}
                <a className="p-link" href={accessibilityContact}>
                  כתבו לי בוואטסאפ
                </a>
              </>
            )}
          </p>
          <a className="p-link" href="/contact">
            לטופס יצירת קשר
          </a>
          {path === "/privacy" && (
            <p id="accessibility">
              <a className="p-link" href="/accessibility">
                הצהרת נגישות
              </a>
            </p>
          )}
        </section>
      )}
    </>
  );
}
