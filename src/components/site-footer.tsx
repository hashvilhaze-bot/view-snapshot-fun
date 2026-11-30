import { Link, useRouteContext } from "@tanstack/react-router";
import logo from "@/assets/hashvil-haze-logo.png.asset.json";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/leads";
import { publishedCatalog } from "@/lib/published-catalog";
import { ContactCtas } from "./renewed/contact-ctas";
import { PhotoCredits } from "./renewed/photo-credits";
import { defaultFooter } from "@/lib/site-menus";
import { siteName } from "@/lib/site-controls";
export function SiteFooter({ trek }: { trek?: string }) {
  const { cms } = useRouteContext({ from: "__root__" });
  const { treks } = publishedCatalog(cms),
    brand = cms.controls?.site_brand;
  const links = cms.controls?.site_menus?.footer ?? defaultFooter;
  return (
    <footer className="p-band p-footer">
      <div className="p-wrap py-12">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <Link to="/">
              <span className="p-footer-logo">
                <img
                  src={brand?.logo || logo.url}
                  alt={brand?.name || siteName}
                  width={180}
                  height={80}
                />
              </span>
            </Link>
            <p className="p-muted mt-5 max-w-[34ch]">
              {brand?.description || "תכנון טיול אישי בנפאל, הכנה בארץ וקשר עם אוהד עד החזרה."}
            </p>
            <div className="p-on-photo mt-6">
              <ContactCtas {...(trek ? { trek } : {})} />
            </div>
          </div>
          <nav aria-label="ניווט תחתון">
            <h2 className="p-h3">מכאן ממשיכים</h2>
            <ul className="p-footer-links">
              {links.map((link, i) => (
                <li key={i}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
            <Link to="/privacy" className="p-link">
              מדיניות פרטיות
            </Link>
            {!links.some((l) => l.href === "/accessibility") && (
              <p>
                <a className="p-link" href="/accessibility">
                  הצהרת נגישות
                </a>
              </p>
            )}
            <h2 className="p-h3 mt-5">שומרים על קשר</h2>
            <p className="mt-3">
              <a href={`tel:${CONTACT_PHONE.replace(/-/g, "")}`}>
                <bdi>{CONTACT_PHONE}</bdi>
              </a>
            </p>
            <p>
              <a href={`mailto:${CONTACT_EMAIL}`}>
                <bdi>{CONTACT_EMAIL}</bdi>
              </a>
            </p>
          </nav>
          <nav aria-label="טרקים">
            <h2 className="p-h3">רעיונות להליכה</h2>
            <ul data-site-list="trek" className="p-footer-links">
              {treks.map((t) => (
                <li key={t.slug} data-site-key={t.sourceSlug} data-site-card="trek-link">
                  <Link to="/treks/$slug" params={{ slug: t.slug }}>
                    {t.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <PhotoCredits />
      </div>
    </footer>
  );
}
