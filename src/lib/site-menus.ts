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
  { label: "עזרה בנגישות האתר", href: "/privacy#accessibility" },
  { label: "לגלות את נפאל", href: "/#nepal" },
  { label: "מי אנחנו", href: "/#about" },
  { label: "איך זה עובד", href: "/#process" },
  { label: "שאלות לפני הדרך", href: "/#faq" },
];
