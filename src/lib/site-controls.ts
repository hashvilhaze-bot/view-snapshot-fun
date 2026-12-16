import { z } from "zod";

export const siteName = "השביל הזה";
export const homeFocus = "טיולים בהימלאיה בהתאמה אישית";
export const defaultHomeTitle = `${siteName} | ${homeFocus}`;
export const defaultHomeDescription =
  "אני אוהד הרץ. בואו נתכנן יחד טיול בהימלאיה בקצב שלכם. גלו שבילים וכפרים בנפאל, הכירו את בהוטן וטיבט וספרו לי מה הייתם רוצים לחוות בדרך.";
const localPath = /^\/(?!\/)[\p{L}\p{N}/_.~-]*$/u;
const privatePath =
  /^\/(?:admin(?:-5452)?|brand|api|auth|profile|pilot|design-guide|media|assets|fonts|__l5e|journal\/assets|_build|_server|_serverFn|@vite|src|node_modules)(?:\/|$)|^\/(?:404|sitemap\.xml|robots\.txt|favicon\.[^/]+)$/i;
export function normalizePath(text: string) {
  let path = text.trim();
  try {
    path = decodeURIComponent(path).normalize("NFC");
  } catch {
    return "";
  }
  if (
    path.length > 300 ||
    !localPath.test(path) ||
    path.includes("//") ||
    path.split("/").some((s) => s === "." || s === "..") ||
    privatePath.test(path)
  )
    return "";
  return path.replace(/\/$/, "") || "/";
}
export function validMenuUrl(text: string) {
  if (/^https:\/\/[^\s\\]+$/i.test(text)) {
    try {
      const u = new URL(text);
      return !!u.hostname && !u.username && !u.password;
    } catch {
      return false;
    }
  }
  const [path, suffix] = text.split(/(?=[?#])/u, 2);
  return (
    !!normalizePath(path || "") &&
    !/[\s\\\p{Cc}]/u.test(text) &&
    (suffix === undefined || suffix.length > 1)
  );
}
const media = z
  .string()
  .max(800)
  .refine(
    (s) =>
      !s ||
      (/^\/(?!\/)/.test(s) && !/[\\\s?#]/.test(s) && !s.split("/").includes("..")) ||
      (/^https:\/\//i.test(s) && validMenuUrl(s)),
  );
export const brandSchema = z
  .object({
    name: z.string().trim().max(80).optional(),
    title: z.string().trim().max(160).optional(),
    description: z.string().trim().max(500).optional(),
    logo: media.optional(),
    icon: media.optional(),
    share: media.optional(),
  })
  .strict();
export type Brand = z.infer<typeof brandSchema>;
const label = z.string().trim().min(1).max(100);
const href = z.string().trim().max(800).refine(validMenuUrl);
const leaf = z.object({ label, href }).strict();
const group = z.object({ label, children: z.array(leaf).min(1).max(40) }).strict();
export const navSchema = z
  .object({
    header: z
      .array(z.union([leaf, group]))
      .max(40)
      .optional(),
    footer: z.array(leaf).max(40).optional(),
  })
  .strict();
export type MenuLink = z.infer<typeof leaf>;
export type MenuItem = MenuLink | z.infer<typeof group>;
export type Menus = z.infer<typeof navSchema>;
const address = z
  .string()
  .min(1)
  .max(300)
  .refine((s) => normalizePath(s) === s);
export const redirectsSchema = z
  .object({
    items: z
      .array(z.object({ from: address, to: address }).strict())
      .max(250)
      .optional(),
  })
  .strict();
export type RedirectRule = { from: string; to: string };
export const controlsSchema = z.object({
  site_brand: brandSchema.optional().catch({}),
  site_menus: navSchema.optional().catch({}),
  site_redirects: redirectsSchema.optional().catch({}),
});
export const controlSections = ["site_brand", "site_menus", "site_redirects"] as const;
export type ControlSection = (typeof controlSections)[number];
type Index = Record<string, { state: string; to?: string | undefined }>;
export function redirectTarget(path: string, rules: RedirectRule[], library: Index = {}) {
  const start = normalizePath(path);
  if (!start) return "";
  let current = start;
  const visited = new Set<string>(),
    manual = new Map(rules.map((r) => [r.from, r.to]));
  while (!visited.has(current)) {
    visited.add(current);
    const entry = library[current],
      next = entry?.state === "redirect" && entry.to ? entry.to : manual.get(current);
    if (!next) return current === start ? "" : current;
    if (normalizePath(next) !== next || !next) return "";
    current = next;
  }
  return "";
}
