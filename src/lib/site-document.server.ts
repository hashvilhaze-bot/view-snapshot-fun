import { appPages } from "./public-address";
import { captureCard, expandCard } from "./site-card-template";
import { parse, type DefaultTreeAdapterMap } from "parse5";
import type {
  DocumentPart,
  SiteChild,
  SiteDocument,
  SiteElement,
  OutlineItem,
} from "./site-document";

type HtmlNode = DefaultTreeAdapterMap["node"];
type HtmlElement = DefaultTreeAdapterMap["element"];
const voids = new Set(
  "area base br col embed hr img input link meta param source track wbr".split(" "),
);
const rawTags = new Set(["script", "style", "noscript"]);
const partNames: Partial<Record<DocumentPart, string>> = {
  page: "תוכן העמוד",
  header: "ראש האתר",
  menu: "תפריט ראשי",
  footer: "תחתית האתר",
};
function esc(s: string) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function hash(s: string) {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  return (n >>> 0).toString(36);
}
function isElement(n: HtmlNode): n is HtmlElement {
  return "tagName" in n;
}
function partOf(tag: string, a: Record<string, string>): DocumentPart | undefined {
  if (tag === "dialog" && a["data-site-popup"] !== undefined && a["id"]) return `popup:${a["id"]}`;
  if (a["id"] === "site-navigation") return "menu";
  if (tag === "header" && a["class"]?.split(" ").includes("site-header")) return "header";
  if (tag === "footer" && a["class"]?.split(" ").includes("p-footer")) return "footer";
  if (tag === "main" && a["id"] === "main-content") return "page";
  return undefined;
}
export function importSiteDocument(html: string, path: string): SiteDocument {
  const parsed = parse(html),
    parts: SiteDocument["parts"] = {},
    cards: SiteDocument["cards"] = {};
  const template = appPages.has(path)
    ? "טופס או כלי תכנון"
    : path.startsWith("/treks/")
      ? "טרק"
      : path.startsWith("/knowledge/")
        ? "מאמר"
        : path.startsWith("/experiences/")
          ? "חוויה"
          : path === "/nepal" || path.startsWith("/destinations/")
            ? "יעד"
            : path === "/"
              ? "דף הבית"
              : "עמוד";
  let runtime: string | undefined;
  function convert(n: HtmlNode, key: string): SiteChild | null {
    if (!isElement(n)) return n.nodeName === "#text" && "value" in n ? n.value : null;
    const tag = n.tagName,
      a: Record<string, string> = {};
    for (const at of n.attrs) {
      const k = at.prefix ? at.prefix + ":" + at.name : at.name;
      if (!k.startsWith("on") && !/^data-(tsd|source|react)/.test(k)) a[k] = at.value;
    }
    if (
      (tag === "script" && a["type"] !== "application/ld+json") ||
      (tag === "link" && (a["rel"] === "modulepreload" || a["as"] === "script")) ||
      (tag === "template" && a["id"]?.startsWith("B:"))
    )
      return null;
    if (a["data-site-runtime"]?.startsWith("/") && !a["data-site-runtime"].startsWith("//"))
      runtime = a["data-site-runtime"];
    const part = partOf(tag, a);
    const scope = part ? (part === "page" ? path : part) : key;
    const children: SiteChild[] = [],
      counters = new Map<string, number>();
    for (const c of n.childNodes) {
      let slot = "text";
      if (isElement(c)) {
        const anchor =
          c.attrs.find((v) => v.name === "data-site-key") ??
          c.attrs.find((v) => v.name === "href" || v.name === "id");
        slot = c.tagName + (anchor ? "-" + anchor.value : "");
      }
      const count = counters.get(slot) ?? 0;
      counters.set(slot, count + 1);
      const child = convert(c, scope + "/" + slot + "." + count);
      if (child !== null) children.push(child);
    }
    const binding =
      a["data-site-bind"] ??
      (a["data-site-list"] ? "collection." + a["data-site-list"] : undefined);
    const node: SiteElement = {
      id: "n" + hash(scope),
      tag,
      attributes: a,
      children,
      ...(binding ? { binding } : {}),
    };
    if (part) {
      parts[part] = node;
      return { reference: part };
    }
    if (a["data-site-card"]) {
      const values: string[] = [];
      const layout = captureCard(node, values);
      const name = a["data-site-card"] + "." + hash(JSON.stringify(layout));
      cards[name] ??= layout;
      return { instance: name, values };
    }
    return node;
  }
  const root = parsed.childNodes.find(isElement);
  if (!root) throw Error("Missing document root");
  const converted = convert(root, "document") as SiteElement;
  return { path, template, parts, cards, root: converted, ...(runtime ? { runtime } : {}) };
}
export function renderSiteDocument(
  doc: SiteDocument,
  options: { runtime?: string; preview?: boolean } = {},
) {
  function render(n: SiteChild): string {
    if (typeof n === "string") return esc(n);
    if ("reference" in n) {
      const part = doc.parts[n.reference];
      return part ? render(part) : "";
    }
    if ("instance" in n) return render(expandCard(doc.cards[n.instance]!, n));
    const { tag, attributes: a } = n;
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
        ? '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src &apos;self&apos; https: data:; style-src &apos;self&apos; &apos;unsafe-inline&apos;; font-src &apos;self&apos; data:; form-action &apos;none&apos;; base-uri &apos;none&apos;"><meta name="robots" content="noindex,nofollow">'
        : "";
    return open + previewHead + inside + extra + "</" + tag + ">";
  }
  return "<!doctype html>" + render(doc.root);
}
export function outlineOf(doc: SiteDocument): OutlineItem[] {
  function words(n: SiteChild): string {
    if (typeof n === "string") return n;
    if ("reference" in n) return "";
    if ("instance" in n) return words(expandCard(doc.cards[n.instance]!, n));
    return n.children.map(words).join("").trim();
  }
  function heading(n: SiteElement): string {
    for (const c of n.children) {
      if (typeof c === "string" || "reference" in c || "instance" in c) continue;
      if (/^h[1-4]$/.test(c.tag)) return words(c);
      const found = heading(c);
      if (found) return found;
    }
    return "";
  }
  function walk(n: SiteChild): OutlineItem[] {
    if (typeof n === "string") return [];
    if ("reference" in n) {
      const p = doc.parts[n.reference];
      return p
        ? [
            {
              id: p.id,
              label: partNames[n.reference] ?? p.attributes["aria-label"] ?? "חלון קופץ",
              children: p.children.flatMap(walk),
            },
          ]
        : [];
    }
    if ("instance" in n) return walk(expandCard(doc.cards[n.instance]!, n));
    const nested = n.children.flatMap(walk);
    let label = n.attributes["aria-label"] || "";
    if (n.binding?.startsWith("collection."))
      label =
        "רשימת תוכן · " +
        ({ trek: "טרקים", article: "מאמרים", experience: "חוויות", destination: "יעדים" }[
          n.binding.slice(11)
        ] ?? "");
    else if (/^h[1-3]$/.test(n.tag)) label = words(n);
    else if (n.tag === "section" || n.tag === "article") label ||= heading(n) || "אזור תוכן";
    else return nested;
    return [{ id: n.id, label: label.slice(0, 100), children: nested }];
  }
  return walk(doc.root);
}
