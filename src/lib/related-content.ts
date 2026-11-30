import { publicPages } from "./site-pages";
import { publishedCatalog } from "./published-catalog";
import { coverForArticle } from "./article-cover";
import { galleries } from "./galleries";
import { redirectTarget } from "./site-controls";
import type { PublicConfig } from "./cms";
import type { Kind } from "./library";
export function relatedOptions(cms: PublicConfig) {
  const catalog = publishedCatalog(cms);
  const rows = new Map<string, { kind: Kind; summary: string; image?: string | undefined }>();
  for (const t of catalog.treks)
    rows.set("/treks/" + t.slug, {
      kind: "trek",
      summary: t.teaser,
      image: galleries[t.sourceSlug]?.[0]?.src,
    });
  for (const a of catalog.articles)
    rows.set("/knowledge/" + a.slug, {
      kind: "article",
      summary: a.summary,
      image: coverForArticle(a.sourceSlug)?.src,
    });
  for (const e of catalog.experiences)
    rows.set("/experiences/" + e.slug, {
      kind: "experience",
      summary: e.teaser,
      image: galleries[e.sourceSlug]?.[0]?.src,
    });
  for (const d of catalog.destinations)
    rows.set(d.to, { kind: "destination", summary: d.blurb, image: d.navImage });
  return publicPages(cms)
    .filter(
      (p) =>
        p.path !== "/404" &&
        !redirectTarget(p.path, cms.controls?.site_redirects?.items ?? [], cms.library),
    )
    .map((p) => {
      const data = rows.get(p.path);
      return {
        ...p,
        kind: data?.kind ?? ("page" as Kind),
        summary: data?.summary ?? cms.library?.[p.path]?.summary ?? "",
        image: cms.pages[p.path]?.image || data?.image,
      };
    });
}
export function resolveRelated(cms: PublicConfig, path: string) {
  return redirectTarget(path, cms.controls?.site_redirects?.items ?? [], cms.library) || path;
}
