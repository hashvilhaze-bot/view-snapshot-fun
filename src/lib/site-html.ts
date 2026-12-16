import { embedVideo, resolvedRatio } from "./video-source";
import type { SiteChild, SiteDocument } from "./site-document";
import { expandCard } from "./site-card-template";
const voids = new Set(
  "area base br col embed hr img input link meta param source track wbr".split(" "),
);
const rawTags = new Set(["script", "style", "noscript"]);
function esc(s: string) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
export function renderFragment(
  doc: SiteDocument,
  child: SiteChild,
  options: { runtime?: string; preview?: boolean; css?: string } = {},
) {
  function render(n: SiteChild): string {
    if (typeof n === "string") return esc(n);
    if ("reference" in n) {
      const part = doc.parts[n.reference];
      return part ? render(part) : "";
    }
    if ("instance" in n) return render(expandCard(doc.cards[n.instance]!, n));
    let { tag, attributes: a } = n;
    if (
      tag === "video" &&
      (a["class"]?.split(" ").includes("site-video") ||
        a["data-ratio"] ||
        embedVideo(a["src"] || ""))
    ) {
      const src = a["src"] || "";
      const embed = embedVideo(src);
      a = {
        ...a,
        "data-ratio": resolvedRatio(src, a["data-ratio"]),
        class: "site-video " + (a["class"] ?? ""),
      };
      if (embed) {
        tag = "iframe";
        a["src"] = embed.url;
        a["allowfullscreen"] = "";
        a["title"] = a["aria-label"] || "סרטון " + embed.provider;
        a["loading"] = "lazy";
        a["referrerpolicy"] = "strict-origin-when-cross-origin";
        a["allow"] = "fullscreen; picture-in-picture";
        for (const k of ["poster", "controls", "playsinline", "preload"]) delete a[k];
      }
    }
    if (
      options.preview &&
      (tag === "script" || tag === "base" || (tag === "meta" && a["http-equiv"] === "refresh"))
    )
      return "";
    const attrs = Object.entries(a)
      .map(([k, v]) => " " + k + '="' + esc(v).replaceAll('"', "&quot;") + '"')
      .join("");
    const inert = options.preview && tag === "body" ? " inert" : "";
    const open =
      "<" + tag + attrs + inert + (options.preview ? ' data-site-node="' + n.id + '"' : "") + ">";
    if (voids.has(tag)) return open;
    const inside = rawTags.has(tag)
      ? n.children.map((x) => (typeof x === "string" ? x : render(x))).join("")
      : n.children.map(render).join("");
    const extra =
      tag === "body" && options.runtime
        ? '<script type="module" src="' +
          esc(options.runtime).replaceAll('"', "&quot;") +
          '"></script>'
        : "";
    const previewHead =
      options.preview && tag === "head"
        ? '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src &apos;self&apos; https: data:; media-src &apos;self&apos; https:; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; style-src &apos;self&apos; &apos;unsafe-inline&apos;; font-src &apos;self&apos; data:; form-action &apos;none&apos;; base-uri &apos;none&apos;"><meta name="robots" content="noindex,nofollow">'
        : "";
    return (
      open +
      previewHead +
      inside +
      (tag === "head" && options.css
        ? '<style id="site-visual-styles">' + options.css + "</style>"
        : "") +
      extra +
      "</" +
      tag +
      ">"
    );
  }
  return render(child);
}
export function renderSiteDocument(
  doc: SiteDocument,
  options: { runtime?: string; preview?: boolean; css?: string } = {},
) {
  return "<!doctype html>" + renderFragment(doc, doc.root, options);
}
