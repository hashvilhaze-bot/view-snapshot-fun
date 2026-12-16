import { concise } from "./seo-suggestions";
import { siteName } from "./site-controls";

export const PUBLIC_ORIGIN = "https://hashvilhaze.co.il";
export const defaultShareImage = "/hashvil-nepal.jpg";
export function currentAddress(value: string) {
  return value.replace(
    /^https:\/\/(?:this-path-napal|view-snapshot-fun)\.lovable\.app(?=\/|$)/i,
    PUBLIC_ORIGIN,
  );
}
export function publicMeta(
  title: string,
  description: string,
  path: string,
  type = "website",
  image = defaultShareImage,
  share?: { title: string; description: string },
) {
  const url = new URL(path, PUBLIC_ORIGIN).href;
  const imageUrl = new URL(currentAddress(image), PUBLIC_ORIGIN).href;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: share?.title ?? title },
      { property: "og:description", content: share?.description ?? description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { property: "og:locale", content: "he_IL" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: imageUrl },
      ...(imageUrl === PUBLIC_ORIGIN + defaultShareImage
        ? [
            { property: "og:image:type", content: "image/jpeg" },
            { property: "og:image:width", content: "1280" },
            { property: "og:image:height", content: "719" },
            {
              property: "og:image:alt",
              content: "פסגת דהאולגירי מרכס קופרה בנפאל · Thapaliyashreeram, CC BY-SA 4.0",
            },
          ]
        : []),
      { name: "twitter:title", content: share?.title ?? title },
      { name: "twitter:description", content: share?.description ?? description },
      { name: "twitter:image", content: imageUrl },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function managedMeta(
  cms: import("./cms").PublicConfig | undefined,
  ...args: Parameters<typeof publicMeta>
) {
  const [baseTitle, baseDescription, path, type, originalImage, share] = args;
  const changed = cms?.library?.[path];
  const brand = cms?.controls?.site_brand,
    name = brand?.name || siteName;
  const originalTitle =
    (path === "/" && brand?.title) ||
    (changed?.state === "published" && changed.title
      ? concise(changed.title, 58 - name.length) + " | " + name
      : baseTitle.replaceAll(siteName, () => name));
  const originalDescription =
    (path === "/" && brand?.description) ||
    (changed?.state === "published" && changed.summary
      ? concise(changed.summary, 155)
      : baseDescription);
  const saved = cms?.pages[path] ?? {};
  const seo = { ...saved, canonical: currentAddress(saved.canonical || "") };
  const defaults = publicMeta(...args);
  const result = publicMeta(
    seo.title || originalTitle,
    seo.description || originalDescription,
    path,
    type,
    seo.image || (path === "/" && brand?.share) || originalImage || brand?.share,
    {
      title:
        seo.title ||
        (path === "/" && brand?.title) ||
        share?.title?.replaceAll(siteName, () => name) ||
        originalTitle,
      description:
        seo.description ||
        (path === "/" && brand?.description) ||
        share?.description ||
        originalDescription,
    },
  );
  return {
    ...result,
    links: seo.canonical ? [{ rel: "canonical", href: seo.canonical }] : result.links,
    meta: [
      ...result.meta.map((tag) => {
        if (tag.property === "og:url" && seo.canonical) return { ...tag, content: seo.canonical };
        if (tag.property === "og:title") return { ...tag, "data-default": originalTitle };
        if (tag.property === "og:description")
          return { ...tag, "data-default": originalDescription };
        if (tag.property === "og:image")
          return {
            ...tag,
            "data-default": defaults.meta.find((t) => t.property === "og:image")?.content,
          };
        return tag;
      }),
      ...(seo.noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
  };
}
