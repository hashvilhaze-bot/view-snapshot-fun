import type { SiteElement } from "./site-document";
import type { VisualSlide } from "./visual-rules";
const elements = (n: SiteElement) =>
  n.children.filter((c): c is SiteElement => typeof c !== "string" && "tag" in c);
function wrapper(n: SiteElement, cls: string): SiteElement | undefined {
  if (n.attributes["class"]?.split(" ").includes(cls)) return n;
  for (const c of elements(n)) {
    const found = wrapper(c, cls);
    if (found) return found;
  }
  return undefined;
}
export function slidesOf(n: SiteElement): VisualSlide[] {
  const pictures = wrapper(n, "p-hero-images"),
    nav = wrapper(n, "p-slide-nav");
  if (!pictures || !nav) return [];
  const buttons = elements(nav).filter((b) => b.attributes["class"]?.includes("p-slide-pick"));
  return elements(pictures)
    .filter((x) => x.tag === "img")
    .map((image, i) => ({
      src: image.attributes["src"]!,
      ...(image.attributes["title"] ? { title: image.attributes["title"] } : {}),
      ...(image.attributes["aria-description"]
        ? { description: image.attributes["aria-description"] }
        : {}),
      alt: image.attributes["alt"] || "",
      name: buttons[i]?.attributes["title"] || image.attributes["alt"] || "",
      position: (image.attributes["class"]?.match(
        /p-hero-(village|lake|mountain|left|right|center|top|bottom)/,
      )?.[1] ?? "center") as VisualSlide["position"],
    }));
}
export function applySlides(n: SiteElement, slides: VisualSlide[]) {
  const pics = wrapper(n, "p-hero-images"),
    nav = wrapper(n, "p-slide-nav");
  if (!pics || !nav) return;
  const play = elements(nav).find((b) => b.attributes["class"]?.includes("p-slide-play"));
  pics.children = slides.map((s, i) => ({
    id: n.id + "photo" + i,
    tag: "img",
    attributes: {
      class: "p-hero-image p-hero-" + s.position,
      src: s.src,
      alt: s.alt,
      ...(s.title ? { title: s.title } : {}),
      ...(s.description ? { "aria-description": s.description } : {}),
      "data-active": String(i === 0),
      "aria-hidden": String(i !== 0),
      fetchpriority: i === 0 ? "high" : "low",
      loading: "eager",
      decoding: "async",
    },
    children: [],
  }));
  nav.children = slides.map((s, i) => ({
    id: n.id + "pick" + i,
    tag: "button",
    attributes: {
      type: "button",
      class: "p-slide-pick",
      "aria-pressed": String(i === 0),
      "aria-label": "הצגת צילום " + (i + 1) + ", " + s.name,
      title: s.name,
    },
    children: [
      { id: n.id + "dot" + i, tag: "span", attributes: { "aria-hidden": "true" }, children: [] },
    ],
  }));
  if (play) nav.children.push(play);
}
