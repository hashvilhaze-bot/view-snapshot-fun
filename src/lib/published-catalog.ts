import {
  articles,
  experiences,
  knowledgeCategories,
  treks,
  type Article,
  type Trek,
} from "./content";
import { destinations } from "./destinations";
import { experienceToItem, trekToItem, type CatalogItem } from "./catalog";
import type { PublicConfig } from "./cms";
type Index = NonNullable<PublicConfig["library"]>;
type ListingRow = Index[string];
type Source = { slug: string };
function entries<T extends Source>(
  kind: string,
  originals: T[],
  pathOf: (row: T) => string,
  index: Index,
) {
  const published = Object.entries(index).filter(
    ([, v]) => v.state === "published" && v.kind === kind,
  );
  const bySource = new Map(published.map(([path, r]) => [r.source, { path, row: r }]));
  const known = new Set(originals.map(pathOf));
  const result: { path: string; original?: T; row?: ListingRow }[] = [];
  for (const original of originals) {
    const path = pathOf(original),
      current = bySource.get(path);
    if (current) result.push({ ...current, original });
    else if (!index[path]) result.push({ path, original });
  }
  for (const [path, row] of published)
    if (!row.source || !known.has(row.source)) result.push({ path, row });
  return result;
}
export type PublicTrek = Pick<
  Trek,
  "slug" | "name" | "days" | "altitude" | "character" | "effortLabel" | "fit" | "notFor" | "teaser"
> & { sourceSlug: string; effort: Trek["effort"] | undefined; totalDaysMin: number | undefined };
function collect(cms: PublicConfig) {
  const index = cms.library ?? {};
  const routes: PublicTrek[] = entries("trek", treks, (t) => "/treks/" + t.slug, index).map(
    ({ path, original: t, row: r }) => {
      const f = r?.card,
        slug = path.split("/").pop()!;
      return {
        slug,
        sourceSlug: t?.slug ?? slug,
        name: r?.title ?? t?.name ?? "",
        teaser: r?.summary ?? t?.teaser ?? "",
        days: f?.walks == null ? (t?.days ?? "") : f.walks ? f.walks + " ימי הליכה" : "",
        altitude: f?.altitude ?? t?.altitude ?? "",
        character: f?.character ?? t?.character ?? "",
        effortLabel: f?.difficulty ?? t?.effortLabel ?? "",
        fit: f?.fit ?? t?.fit ?? "",
        notFor: f?.notFor ?? t?.notFor ?? "",
        effort: !f?.difficulty || t?.effortLabel === f.difficulty ? t?.effort : undefined,
        totalDaysMin: t?.totalDaysMin,
      };
    },
  );
  const activities = entries("experience", experiences, (e) => "/experiences/" + e.slug, index).map(
    ({ path, original: e, row: r }) => {
      const slug = path.split("/").pop()!,
        base = e ? experienceToItem(e) : undefined;
      return {
        slug,
        sourceSlug: e?.slug ?? slug,
        name: r?.title ?? e?.name ?? "",
        teaser: r?.card?.teaser || r?.summary || e?.teaser || "",
        meta: r?.card?.kicker ?? e?.kicker ?? "",
        combine: r?.card?.combine ?? e?.combine ?? "",
        category: base?.category ?? "חוויות נוספות",
        base,
      };
    },
  );
  const guides: (Article & { sourceSlug: string })[] = entries(
    "article",
    articles,
    (a) => "/knowledge/" + a.slug,
    index,
  ).map(({ path, original: a, row: r }) => ({
    ...a,
    slug: path.split("/").pop()!,
    sourceSlug: a?.slug ?? path.split("/").pop()!,
    title: r?.title ?? a?.title ?? "",
    summary: r?.summary ?? a?.summary ?? "",
    category:
      knowledgeCategories.find((c) => c === r?.category) ?? a?.category ?? knowledgeCategories[0],
    quickAnswer: r?.answer ?? a?.quickAnswer ?? "",
    kicker: r?.card?.kicker ?? a?.kicker ?? "",
    body: a?.body ?? [],
  }));
  const countries = entries("destination", destinations, (d) => d.to, index).map(
    ({ path, original: d, row: r }) => ({
      slug: path.split("/").pop()!,
      to: path,
      name: d?.status === "opening" ? d.name : r?.title || d?.name || "",
      blurb: r?.summary ?? d?.blurb ?? "",
      character: d?.character ?? "",
      cta: d?.cta ?? "לפרטי היעד",
      image: d?.image,
      imageAlt: d?.imageAlt ?? "",
      status: d?.status,
      navImage: d ? "/nav/" + d.slug + ".webp" : undefined,
    }),
  );
  const choices: CatalogItem[] = [
    ...routes.map((t) => {
      const original = treks.find((o) => o.slug === t.sourceSlug),
        base = original ? trekToItem(original) : undefined;
      return {
        kind: "trek" as const,
        slug: t.slug,
        name: t.name,
        teaser: t.teaser,
        meta: [t.days, t.altitude, t.effortLabel].filter(Boolean).join(" · "),
        interests: base?.interests ?? ["הרים וטרקים" as const],
        intensity: t.effort,
        totalDaysMin: t.totalDaysMin,
        physical: true,
      };
    }),
    ...activities.map((e) => ({
      ...e.base,
      kind: "experience" as const,
      slug: e.slug,
      name: e.name,
      teaser: e.teaser,
      meta: e.meta,
      interests: e.base?.interests ?? [],
      physical: e.base?.physical ?? false,
    })),
  ];
  return {
    treks: routes,
    experiences: activities,
    articles: guides,
    destinations: countries,
    choices,
  };
}
const empty: PublicConfig = { pages: {}, integrations: {} };
const cache = new WeakMap<PublicConfig, ReturnType<typeof collect>>();
export function publishedCatalog(cms: PublicConfig = empty) {
  const hit = cache.get(cms);
  if (hit) return hit;
  const result = collect(cms);
  cache.set(cms, result);
  return result;
}
