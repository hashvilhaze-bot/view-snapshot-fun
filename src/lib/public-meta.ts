import defaultShareImage from "@/assets/gallery/khopra-danda.jpg";
import { siteName } from "./site-controls";

export const PUBLIC_ORIGIN = "https://this-path-napal.lovable.app";
export function publicMeta(
  title: string,
  description: string,
  path: string,
  type = "website",
  image = defaultShareImage,
  share?: { title: string; description: string },
) {
  const url = new URL(path, PUBLIC_ORIGIN).href;
  const imageUrl = new URL(image, PUBLIC_ORIGIN).href;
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
      ? changed.title + " | " + name
      : baseTitle.replaceAll(siteName, () => name));
  const originalDescription =
    (path === "/" && brand?.description) ||
    (changed?.state === "published" && changed.summary ? changed.summary : baseDescription);
  const seo = cms?.pages[path] ?? {};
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
