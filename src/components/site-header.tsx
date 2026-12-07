import { useRouterState, useRouteContext } from "@tanstack/react-router";
import { useEffect } from "react";
import { brandLogo } from "@/lib/brand-assets";
import { useLocale } from "@/hooks/use-locale";
import { publishedCatalog } from "@/lib/published-catalog";
import { whatsappHref } from "@/lib/leads";
import { navigation } from "@/lib/public-navigation";
import { defaultHeader } from "@/lib/site-menus";
import { siteName } from "@/lib/site-controls";
import { WhatsappIcon } from "./whatsapp-icon";

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { cms } = useRouteContext({ from: "__root__" });
  const { destinations } = publishedCatalog(cms);
  const { t, locale } = useLocale(),
    wa = whatsappHref();
  const menu = cms.controls?.site_menus?.header;
  const items = menu ?? defaultHeader(destinations, locale);
  const brand = cms.controls?.site_brand,
    name = brand?.name || siteName;
  useEffect(navigation, [pathname, menu, cms]);
  const current = (url: string) =>
    url === pathname || (url !== "/" && pathname.startsWith(url + "/"));
  return (
    <header className="site-header">
      <div className="site-frame site-nav-bar">
        <a href="/" aria-label={name + ", דף הבית"} className="site-brand">
          <img src={brandLogo(brand?.logo)} alt={name} width={268} height={138} />
        </a>
        <nav
          key={pathname}
          id="site-navigation"
          aria-label="ניווט ראשי"
          className="site-nav"
          data-mobile-open="false"
        >
          {items.map((item, i) => {
            if ("href" in item)
              return (
                <a
                  href={item.href}
                  key={i}
                  aria-current={pathname === item.href ? "page" : undefined}
                  data-current={current(item.href)}
                  className="site-nav-link"
                >
                  {item.label}
                </a>
              );
            const panel = !menu && i === 1 ? "site-destinations" : "site-submenu-" + i;
            return (
              <div key={i} className="dest-nav">
                <button
                  type="button"
                  className="site-nav-link"
                  aria-expanded="false"
                  aria-controls={panel}
                  data-current={item.children.some((c) => current(c.href))}
                >
                  {item.label}
                </button>
                <div id={panel} hidden className="dest-popover">
                  <div className="dest-card" data-site-list={menu ? undefined : "destination"}>
                    {item.children.map((child, j) => {
                      const d = destinations.find((v) => v.to === child.href);
                      return (
                        <a
                          key={j}
                          href={child.href}
                          aria-current={pathname === child.href ? "page" : undefined}
                          className={child.href === "/destinations" ? "dest-all" : "dest-option"}
                          data-site-card={d ? "destination-menu-link" : undefined}
                          data-site-key={d?.slug}
                        >
                          {d ? (
                            <>
                              <div>
                                <strong>{child.label}</strong>
                                <span>{d.character}</span>
                              </div>
                              {d.navImage && (
                                <img
                                  src={d.navImage}
                                  alt=""
                                  width={104}
                                  height={68}
                                  loading="lazy"
                                />
                              )}
                            </>
                          ) : (
                            child.label
                          )}
                        </a>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
        <div className="site-header-actions">
          {wa && (
            <a className="site-contact" href={wa} target="_blank" rel="noopener noreferrer">
              <WhatsappIcon />
              {t("cta.writeOhad")}
            </a>
          )}
          {items.length > 0 && (
            <button
              type="button"
              className="site-menu-toggle"
              disabled
              aria-expanded="false"
              aria-controls="site-navigation"
              data-open-label={t("nav.close")}
              data-closed-label={t("nav.menu")}
            >
              {t("nav.menu")}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
