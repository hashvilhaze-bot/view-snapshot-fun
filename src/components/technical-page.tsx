import data from "@/lib/technical-pages.json";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/leads";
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
      {!missing && (
        <section className="site-frame site-reading inner-section">
          <h2 className="p-h2">פנייה לאוהד</h2>
          <p>
            <a className="p-link" href={"mailto:" + CONTACT_EMAIL}>
              <bdi>{CONTACT_EMAIL}</bdi>
            </a>{" "}
            ·{" "}
            <a className="p-link" href={"tel:" + CONTACT_PHONE}>
              <bdi>{CONTACT_PHONE}</bdi>
            </a>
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
