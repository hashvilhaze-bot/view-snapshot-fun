import { useRouteContext } from "@tanstack/react-router";
import { brandLogo } from "@/lib/brand-assets";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/leads";
import { publishedCatalog } from "@/lib/published-catalog";
import { ContactCtas } from "./renewed/contact-ctas";
import { PhotoCredits } from "./renewed/photo-credits";
import { footerNavigation } from "@/lib/site-menus";
import { siteName, type MenuLink } from "@/lib/site-controls";

const designerMessage = "היי, הגעתי דרך האתר השביל הזה ואשמח לדבר על עיצוב ובניית אתר";
function FooterGroup({ title, links }: { title: string; links: (MenuLink & { type?: string })[] }) {
  if (!links.length) return null;
  return (
    <nav aria-label={title}>
      <h2 className="p-h3">{title}</h2>
      <ul className="p-footer-links">
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href}>
              {link.type && <small>{link.type}</small>}
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
export function SiteFooter({ trek }: { trek?: string }) {
  const { cms } = useRouteContext({ from: "__root__" });
  const { treks, articles, destinations } = publishedCatalog(cms);
  const brand = cms.controls?.site_brand;
  const recent = cms.recentContent ?? [
    ...articles
      .slice(0, 2)
      .map((a) => ({ kind: "article", title: a.title, path: "/knowledge/" + a.slug })),
    ...treks.slice(0, 2).map((t) => ({ kind: "trek", title: t.name, path: "/treks/" + t.slug })),
  ];
  return (
    <footer className="p-band p-footer">
      <div className="p-wrap footer-inner">
        <div className="footer-columns">
          <div className="footer-brand">
            <a href="/" className="p-footer-logo">
              <img
                src={brandLogo(brand?.logo, true)}
                alt={brand?.name || siteName}
                width={268}
                height={138}
              />
            </a>
            <p className="p-muted">
              {brand?.description ||
                "אני אוהד הרץ. נתכנן יחד את הטיול להימלאיה ואשאר איתכם בקשר עד שתחזרו הביתה."}
            </p>
            <div className="p-on-photo">
              <ContactCtas {...(trek ? { trek } : {})} />
            </div>
            <div className="footer-contact">
              <a href={"tel:" + CONTACT_PHONE.replace(/-/g, "")}>
                <bdi>{CONTACT_PHONE}</bdi>
              </a>
              <a href={"mailto:" + CONTACT_EMAIL}>
                <bdi>{CONTACT_EMAIL}</bdi>
              </a>
            </div>
          </div>
          <FooterGroup
            title="ניווט ומידע"
            links={footerNavigation(cms.controls?.site_menus?.footer)}
          />
          <FooterGroup
            title="יעדים"
            links={destinations.map((d) => ({ href: d.to, label: d.name }))}
          />
          <FooterGroup
            title="חדש באתר"
            links={recent.map((r) => ({
              href: r.path,
              label: r.title,
              type: r.kind === "article" ? "מאמר" : "טרק",
            }))}
          />
        </div>
        <div className="footer-base">
          <div className="footer-policies">
            <a href="/accessibility">הצהרת נגישות</a>
            <a href="/privacy">מדיניות פרטיות</a>
          </div>
          <a
            className="footer-credit"
            href={"https://wa.me/972526755873?text=" + encodeURIComponent(designerMessage)}
          >
            עיצוב ובניית האתר · ירדן לזר
          </a>
        </div>
        <PhotoCredits />
      </div>
    </footer>
  );
}
