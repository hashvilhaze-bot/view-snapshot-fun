import { dictionary, type Locale } from "./i18n";
import type { MenuItem, MenuLink } from "./site-controls";

export function defaultHeader(
  countries: { name: string; to: string }[],
  locale: Locale = "he",
): MenuItem[] {
  const t = dictionary[locale];
  return [
    { label: t["nav.home"], href: "/" },
    {
      label: t["nav.destinations"],
      children: [
        ...countries.map((d) => ({ label: d.name, href: d.to })),
        { label: t["nav.allDestinations"], href: "/destinations" },
      ],
    },
    { label: t["nav.treks"], href: "/treks" },
    { label: t["nav.experiences"], href: "/experiences" },
    { label: t["nav.knowledge"], href: "/knowledge" },
    { label: t["nav.about"], href: "/about" },
    { label: t["nav.contact"], href: "/contact" },
  ];
}
export const defaultFooter: MenuLink[] = [
  { label: "דף הבית", href: "/" },
  { label: "כל הטרקים", href: "/treks" },
  { label: "מרכז הידע", href: "/knowledge" },
  { label: "שאלון הכוונה לטיול", href: "/match" },
  { label: "צור קשר", href: "/contact" },
  { label: "חוויות בנפאל", href: "/experiences" },
  { label: "מי אנחנו", href: "/about" },
];
// Legal pages have a permanent place in the footer. Migrate the old About anchor to its page.
export function footerNavigation(links: MenuLink[] = defaultFooter) {
  const seen = new Set<string>(["/privacy", "/accessibility"]);
  return links.flatMap((link) => {
    const href = link.href === "/#about" ? "/about" : link.href;
    if (href.includes("#") || seen.has(href)) return [];
    seen.add(href);
    return [href === link.href ? link : { ...link, href }];
  });
}
