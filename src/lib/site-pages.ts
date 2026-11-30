import { articles, experiences, treks } from "./content";
import type { PublicConfig } from "./cms";
import { normalizePath, redirectTarget, type RedirectRule } from "./site-controls";
export const sitePages = [
  ...Object.entries({
    "/": "דף הבית",
    "/treks": "טרקים ומסלולים",
    "/treks/compare": "השוואת טרקים",
    "/experiences": "חוויות",
    "/knowledge": "מרכז הידע",
    "/about": "מי אנחנו",
    "/contact": "צור קשר",
    "/nepal": "נפאל",
    "/destinations": "יעדים",
    "/destinations/bhutan": "בהוטן",
    "/destinations/tibet": "טיבט",
    "/quote": "בקשת הצעה",
    "/privacy": "מדיניות פרטיות",
    "/accessibility": "הצהרת נגישות",
    "/404": "עמוד לא נמצא (404)",
    "/match": "שאלון הכוונה",
  }).map(([path, name]) => ({ path, name })),
  ...treks.map((t) => ({ path: "/treks/" + t.slug, name: t.name })),
  ...experiences.map((t) => ({ path: "/experiences/" + t.slug, name: t.name })),
  ...articles.map((t) => ({ path: "/knowledge/" + t.slug, name: t.title })),
];
export function pageName(
  path: string,
  library?: Record<string, { title?: string | undefined; to?: string | undefined }>,
) {
  const entry = library?.[path];
  return (
    (entry?.to && library?.[entry.to]?.title) ||
    entry?.title ||
    sitePages.find((p) => p.path === path)?.name ||
    path
  );
}

export function publicPages(cms: PublicConfig) {
  const paths = new Set([...sitePages.map((p) => p.path), ...Object.keys(cms.library ?? {})]);
  return Array.from(paths)
    .filter((p) => p !== "/404" && (!cms.library?.[p] || cms.library[p]?.state === "published"))
    .map((path) => ({ path, name: pageName(path, cms.library) }));
}

export function redirectError(cms: PublicConfig, items: RedirectRule[]) {
  const pages = new Set(publicPages(cms).map((p) => p.path));
  const sources = new Set<string>();
  for (const rule of items) {
    if (!normalizePath(rule.from) || !normalizePath(rule.to) || rule.from === "/")
      return "הזינו שתי כתובות פנימיות. כתובת המקור צריכה להיות עמוד ציבורי מלבד דף הבית.";
    if (sources.has(rule.from) || cms.library?.[rule.from]?.state === "redirect")
      return "כבר קיימת הפניה מהכתובת הזאת.";
    sources.add(rule.from);
    const target = redirectTarget(rule.from, items, cms.library);
    if (!target) return "ההפניה מחזירה מטיילים לכתובת שכבר ביקרו בה. בחרו יעד אחר.";
    if (!pages.has(target)) return "בחרו עמוד יעד שפורסם באתר.";
  }
  return "";
}
