import { synchronizeFaq } from "./visual-faq";
import { spanColor } from "./inline-text";
import { slidesOf, applySlides } from "./visual-gallery";
import { safeAddress, type VisualSlide } from "./visual-rules";
import type { SiteDocument, SiteChild, SiteElement, DocumentPart } from "./site-document";
import { expandCard } from "./site-card-template";
import type { Layers, VisualOp, VisualPatch, RichSpan } from "./visual-rules";

type Node = SiteElement;
const element = (
  id: string,
  tag: string,
  children: SiteChild[] = [],
  attributes: Record<string, string> = {},
): Node => ({ id, tag, children, attributes });
const isNode = (c: SiteChild): c is Node => typeof c !== "string" && "tag" in c;
export const hash = (s: string) => {
  let n = 2166136261;
  for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
  return (n >>> 0).toString(36);
};
export const nodeText = (n: Node): string =>
  n.children.map((c) => (typeof c === "string" ? c : isNode(c) ? nodeText(c) : "")).join("");
export const tagNames: Record<string, string> = {
  form: "טופס",
  label: "תווית שדה",
  input: "שדה",
  textarea: "שדה טקסט",
  select: "רשימת בחירה",
  fieldset: "קבוצת שדות",
  aside: "תוכן משלים",
  main: "עמוד",
  section: "אזור",
  article: "כתבה",
  div: "קונטיינר",
  p: "פסקה",
  a: "קישור",
  img: "תמונה",
  video: "וידאו",
  nav: "תפריט",
  header: "ראש האתר",
  footer: "פוטר",
  details: "שאלה ותשובה",
  summary: "שאלה",
  ul: "רשימה",
  ol: "רשימה",
  li: "פריט רשימה",
  dl: "נתוני המסלול",
  dt: "כותרת הנתון",
  dd: "ערך הנתון",
  figure: "תצלום",
  figcaption: "כיתוב תמונה",
  span: "טקסט",
  strong: "טקסט מודגש",
  em: "טקסט נטוי",
  h1: "כותרת ראשית",
  h2: "כותרת",
  h3: "כותרת משנה",
  h4: "כותרת משנה",
  h5: "כותרת משנה",
  h6: "כותרת משנה",
  blockquote: "ציטוט",
  button: "כפתור",
};
export interface PickNode {
  id: string;
  tag: string;
  name: string;
  parent: string | null;
  children: string[];
  addresses: Record<string, string>;
  canText: boolean;
  canArrange: boolean;
  canMove: boolean;
  canInsert: boolean;
  value: string;
  rich?: RichSpan[];
  slides?: VisualSlide[];
  galleryOwner?: string;
  attributes: Record<string, string>;
  binding?: string;
}
export interface Scene {
  doc: SiteDocument;
  nodes: Record<string, PickNode>;
  roots: string[];
  css: string;
}
export function richChildren(id: string, spans: RichSpan[]): SiteChild[] {
  return spans.map((s, i) => {
    let item: SiteChild = s.text;
    const key = id + "r" + i;
    if (s.bold) item = element(key + "b", "strong", [item]);
    if (s.italic) item = element(key + "i", "em", [item]);
    if (s.underline) item = element(key + "u", "u", [item]);
    if (s.href && safeAddress(s.href)) item = element(key + "a", "a", [item], { href: s.href });
    if (s.color || s.size)
      item = element(key + "s", "span", [item], {
        style: [
          s.color && "color:" + spanColor(s.color),
          s.size && "font-size:" + { small: ".85em", large: "1.25em", larger: "1.5em" }[s.size],
        ]
          .filter(Boolean)
          .join(";"),
      });
    return item;
  });
}
const labels: Record<string, string> = {
  paragraph: "כתבו כאן את הטקסט",
  heading: "כותרת חדשה",
  link: "לשאלון ההכוונה",
  question: "שאלה חדשה",
  card: "כותרת הכרטיס",
};
export function block(kind: string, seed: string): Node {
  let i = 0;
  const n = (tag: string, ch: SiteChild[] = [], attrs: Record<string, string> = {}) =>
    element("a" + hash(seed + "/" + i++), tag, ch, attrs);
  const p = () => n("p", [labels["paragraph"]!], { class: "p-lead" });
  const image = () =>
    n("img", [], {
      src: "/nav/nepal.webp",
      alt: "נוף בנפאל",
      loading: "lazy",
      class: "rounded-xl",
    });
  const question = () =>
    n(
      "details",
      [n("summary", [labels["question"]!]), n("div", [p()], { class: "faq-response" })],
      { class: "p-rule" },
    );
  const video = () =>
    n("video", [], {
      class: "site-video",
      controls: "",
      playsinline: "",
      preload: "metadata",
      poster: "/nav/nepal.webp",
    });
  const section = (children: SiteChild[], cls = "") =>
    n("section", [n("div", children, { class: "site-frame ve-preset " + cls })], {
      class: "p-section ve-section",
    });
  const heading = () => n("h2", [labels["heading"]!], { class: "p-h2" });
  switch (kind) {
    case "videoSection":
      return section([heading(), video()], "ve-video-section");
    case "photoSection":
      return section([image(), p()], "ve-photo");
    case "gallerySection":
      return section([heading(), n("div", [image(), image(), image()], { class: "ve-tiles" })]);
    case "splitSection":
      return section([n("div", [heading(), p()], { class: "ve-preset" }), image()], "ve-split");
    case "actionSection":
      return section(
        [
          n("h2", ["מה תרצו לגלות בנפאל?"], { class: "p-h2" }),
          p(),
          n("a", ["לשאלון ההכוונה"], { href: "/match", class: "p-btn p-btn-primary" }),
        ],
        "ve-action",
      );
    case "menuGroup":
      return n(
        "details",
        [
          n("summary", ["תת תפריט"]),
          n("div", [n("a", ["לשאלון ההכוונה"], { href: "/match", class: "site-nav-link" })], {
            class: "ve-sub-links",
          }),
        ],
        { class: "ve-submenu" },
      );
    case "menuLink":
      return n("a", ["קישור בתפריט"], { href: "/treks", class: "site-nav-link" });
    case "paragraph":
      return p();
    case "heading":
      return n("h2", [labels["heading"]!], { class: "p-h2" });
    case "link":
      return n("a", [labels["link"]!], { class: "p-btn p-btn-primary", href: "/match" });
    case "image":
      return image();
    case "video":
      return video();
    case "list":
      return n("ul", [n("li", ["פריט חדש"])], { class: "list-disc ps-6" });
    case "container":
      return n("div", [], { class: "site-frame" });
    case "faq":
      return n("div", [question()], { class: "site-faq" });
    case "question":
      return question();
    case "gallery":
      return n("div", [image(), image()], { class: "archive-grid" });
    case "card":
      return n(
        "article",
        [
          image(),
          n("div", [n("h3", [labels["card"]!], { class: "p-h3" }), p()], { class: "archive-copy" }),
        ],
        { class: "archive-card" },
      );
    default:
      return n("section", [n("div", [], { class: "site-frame" })], { class: "p-section" });
  }
}
function originalRuns(n: Node): RichSpan[] {
  const spans: RichSpan[] = [];
  function read(child: SiteChild, marks: Omit<RichSpan, "text">) {
    if (typeof child === "string") {
      spans.push({ ...marks, text: child });
      return;
    }
    if (!isNode(child)) return;
    const next = { ...marks };
    if (child.tag === "strong" || child.tag === "b") next.bold = true;
    if (child.tag === "i" || child.tag === "em") next.italic = true;
    if (child.tag === "u") next.underline = true;
    if (child.tag === "a" && child.attributes["href"] && safeAddress(child.attributes["href"]))
      next.href = child.attributes["href"];
    if (child.tag === "br") spans.push({ ...marks, text: "\n" });
    else child.children.forEach((c) => read(c, next));
  }
  n.children.forEach((c) => read(c, {}));
  return spans;
}
function regionName(n: Node): string {
  if (n.tag === "section" || n.tag === "article") {
    const heading = (x: Node): string =>
      /^h[1-3]$/.test(x.tag)
        ? nodeText(x)
        : (x.children.filter(isNode).map(heading).find(Boolean) ?? "");
    const name = heading(n);
    if (name) return name.slice(0, 52);
  }
  if (n.tag === "div") {
    const cls = n.attributes["class"]?.split(" ") ?? [];
    if (cls.includes("grid")) return "רשת";
    if (cls.includes("flex")) return cls.includes("flex-col") ? "עמודה" : "שורה";
  }
  return "";
}
const inline = new Set(["a", "span", "em", "strong", "b", "i", "u", "br", "small", "bdi"]);
function editableText(n: Node): boolean {
  return (
    [
      "p",
      "a",
      "summary",
      "li",
      "span",
      "strong",
      "em",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "figcaption",
      "blockquote",
    ].includes(n.tag) &&
    n.children.every((c) => typeof c === "string" || (isNode(c) && inline.has(c.tag)))
  );
}
function ownCopy(node: Node, seed: string): Node {
  const copy = structuredClone(node);
  const ids = new Map<string, string>();
  function walk(n: Node, path: string) {
    n.id = "a" + hash(seed + path);
    if (n.attributes["id"]) {
      const id = "section-" + n.id;
      ids.set(n.attributes["id"], id);
      n.attributes["id"] = id;
    }
    n.children.forEach((c, i) => {
      if (isNode(c)) walk(c, path + "/" + i);
    });
  }
  function relink(n: Node) {
    for (const key of ["aria-labelledby", "aria-controls", "aria-describedby", "for"]) {
      if (n.attributes[key])
        n.attributes[key] = n.attributes[key]
          .split(" ")
          .map((x) => ids.get(x) ?? x)
          .join(" ");
    }
    if (n.attributes["href"]?.startsWith("#")) {
      const id = ids.get(n.attributes["href"].slice(1));
      if (id) n.attributes["href"] = "#" + id;
    }
    n.children.forEach((c) => {
      if (isNode(c)) relink(c);
    });
  }
  walk(copy, "");
  relink(copy);
  return copy;
}
interface Ref {
  node: Node;
  parent?: Node;
  part: DocumentPart;
  addresses: Record<string, string>;
  arrange: boolean;
  container: boolean;
  canText: boolean;
}
function hasManaged(n: Node): boolean {
  return (
    n.tag === "h1" ||
    ["form", "input", "button"].includes(n.tag) ||
    !!n.attributes["data-site-list"] ||
    n.children.some((c) => typeof c !== "string" && (!isNode(c) || hasManaged(c)))
  );
}
const cssName = (key: string) => key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
export function visualScene(
  base: SiteDocument,
  pageId: string,
  kind: string,
  layers: Layers,
  editor = false,
): Scene {
  const doc = { ...base, root: structuredClone(base.root), parts: structuredClone(base.parts) },
    pageScope = "page:" + pageId;
  const labels = new Map<string, string>(),
    rich = new Map<string, RichSpan[]>(),
    styles = new Map<string, Map<string, Extract<VisualPatch, { field: "style" }>["value"]>>();
  const loc = new Map<string, string>(),
    partRules = new Map<string, string>();
  function duplicate(source: Node, seed: string): Node {
    const copy = ownCopy(source, seed);
    function inherit(original: Node, target: Node) {
      const rules = styles.get(original.id);
      if (rules) styles.set(target.id, new Map(rules));
      const label = labels.get(original.id);
      if (label !== undefined) labels.set(target.id, label);
      const spans = rich.get(original.id);
      if (spans) rich.set(target.id, spans);
      original.children.forEach((child, i) => {
        const other = target.children[i];
        if (isNode(child) && other && isNode(other)) inherit(child, other);
      });
    }
    inherit(source, copy);
    return copy;
  }
  function expand(n: Node) {
    n.children = n.children.map((c) => {
      if (typeof c === "string" || "reference" in c) return c;
      const child = "instance" in c ? expandCard(base.cards[c.instance]!, c) : c;
      expand(child);
      return child;
    });
  }
  Object.values(doc.parts).forEach((n) => {
    if (n) expand(n);
  });
  function index() {
    const refs: Ref[] = [],
      nodes: Scene["nodes"] = {},
      roots: string[] = [];
    function walk(
      n: Node,
      part: DocumentPart,
      slot: string,
      parent?: Node,
      ancestor: string | null = null,
      card?: { family: string; slot: string },
      managed = false,
      widget = "",
      galleryOwner = "",
    ) {
      const classes = n.attributes["class"]?.split(" ") ?? [];
      if (classes.includes("p-hero-slides")) galleryOwner = n.id;
      if (classes.includes("route-viewer")) widget = "route";
      if (classes.includes("p-hero-images") || classes.includes("p-slide-nav")) widget = "slides";
      const family = n.attributes["data-site-card"];
      if (family) card = { family, slot: "root" };
      // Preserve original template addresses while siblings move or are inserted.
      const stable = loc.get(n.id) ?? slot;
      loc.set(n.id, stable);
      const added = n.attributes["data-ve-key"];
      const addresses: Record<string, string> = {};
      if (part === "page") {
        addresses[pageScope] = n.id;
        if (kind !== "page" && !managed)
          addresses["template:" + kind] = added ?? "t" + hash(stable);
      } else addresses["part:" + part] = n.id;
      if (card) addresses["card:" + card.family] = added ?? "c" + hash(card.slot);
      const locked = managed || !!family;
      const container =
        [
          "main",
          "section",
          "article",
          "div",
          "footer",
          "header",
          "nav",
          "blockquote",
          "li",
        ].includes(n.tag) &&
        !locked &&
        !n.attributes["data-site-list"] &&
        !n.attributes["role"];
      const arrange =
        !!parent &&
        !locked &&
        !widget &&
        n.tag !== "summary" &&
        parent.tag !== "picture" &&
        !hasManaged(n);
      const text =
        (editableText(n) || rich.has(n.id)) &&
        !widget &&
        !n.binding &&
        !n.attributes["data-site-bind"] &&
        n.tag !== "h1" &&
        !locked;
      const selectable =
        !!tagNames[n.tag] &&
        !n.attributes["aria-hidden"]?.includes("true") &&
        !n.attributes["class"]?.split(" ").includes("sr-only");
      let nextAncestor = ancestor;
      if (selectable) {
        refs.push({
          node: n,
          part,
          addresses,
          arrange,
          container: container && !widget,
          canText: text,
          ...(parent ? { parent } : {}),
        });
        if (editor) {
          const value = nodeText(n).trim();
          const name =
            labels.get(n.id) ||
            n.attributes["aria-label"] ||
            n.attributes["alt"] ||
            (text || /^h\d$/.test(n.tag) ? value.slice(0, 52) : "") ||
            regionName(n) ||
            tagNames[n.tag]!;
          nodes[n.id] = {
            id: n.id,
            tag: n.tag,
            name,
            parent: ancestor,
            children: [],
            addresses,
            canText: text,
            canArrange: arrange,
            canMove:
              !!parent &&
              !locked &&
              !widget &&
              parent.tag !== "picture" &&
              !["summary", "input", "select", "textarea", "option"].includes(n.tag),
            canInsert: container && !widget,
            value,
            ...(galleryOwner ? { galleryOwner } : {}),
            ...(classes.includes("p-hero-slides") ? { slides: slidesOf(n) } : {}),
            attributes: n.attributes,
            ...(n.binding ? { binding: n.binding } : {}),
            ...(text ? { rich: rich.get(n.id) ?? originalRuns(n) } : {}),
          };
          if (ancestor) nodes[ancestor]!.children.push(n.id);
          else roots.push(n.id);
          nextAncestor = n.id;
        }
      }
      if (["svg", "video"].includes(n.tag)) return;
      const counts: Record<string, number> = {};
      for (const c of n.children) {
        if (!isNode(c)) continue;
        const k = c.tag + ":" + (counts[c.tag] ?? 0);
        counts[c.tag] = (counts[c.tag] ?? 0) + 1;
        walk(
          c,
          part,
          stable + "/" + k,
          n,
          nextAncestor,
          card ? { family: card.family, slot: card.slot + "/" + k } : undefined,
          locked || !!n.attributes["data-site-list"],
          widget,
          galleryOwner,
        );
      }
    }
    for (const [key, n] of Object.entries(doc.parts)) {
      if (n) walk(n, key as DocumentPart, key);
    }
    return { refs, nodes, roots };
  }
  let tree = index();
  const scopeOrder = Object.keys(layers).sort(
    (a, b) => Number(a === pageScope) - Number(b === pageScope),
  );
  for (const scope of scopeOrder) {
    const snapshots = new Map<string, Node>();
    const inheritedStyles = new Map(
      Array.from(styles, ([id, values]) => [id, new Map(values)] as const),
    );
    for (const op of layers[scope] ?? []) {
      const targets = tree.refs.filter((r) => r.addresses[scope] === op.target);
      for (const ref of targets) {
        const n = ref.node,
          at = ref.parent?.children.indexOf(n) ?? -1;
        if (op.op === "edit") {
          const p = op.patch;
          if (p.field === "part" && n.tag === "main" && scope === pageScope)
            partRules.set(p.value.part, p.value.variant);
          else if (
            p.field === "slides" &&
            scope === pageScope &&
            n.attributes["class"]?.split(" ").includes("p-hero-slides")
          )
            applySlides(n, p.value);
          else if (p.field === "style") {
            let rules = styles.get(n.id);
            if (!rules) {
              rules = new Map();
              styles.set(n.id, rules);
            }
            const property = [p.value.device, p.value.state, p.value.prop].join(".");
            const next = p.value.value ? p.value : inheritedStyles.get(n.id)?.get(property);
            if (next) rules.set(property, next);
            else rules.delete(property);
          } else if (p.field === "name") labels.set(n.id, p.value);
          else if (p.field === "rich" && ref.canText && !scope.startsWith("template:")) {
            const spans = n.tag === "a" ? p.value.map(({ href, ...span }) => span) : p.value;
            n.children = richChildren(n.id, spans);
            rich.set(n.id, spans);
          } else if (!scope.startsWith("card:") && !scope.startsWith("template:")) {
            if (p.field === "placeholder" && ["input", "textarea"].includes(n.tag))
              n.attributes["placeholder"] = p.value;
            if (p.field === "labelText" && ["label", "button", "option"].includes(n.tag)) {
              const i = n.children.findIndex((c) => typeof c === "string" && c.trim());
              if (i < 0) n.children.unshift(p.value);
              else n.children[i] = p.value;
            }
            if (p.field === "image" && n.tag === "img") {
              const m = p.value,
                prior = n.attributes["src"];
              Object.assign(n.attributes, {
                src: m.src,
                alt: m.decorative ? "" : m.alt,
                title: m.title,
                "aria-description": m.description,
              });
              delete n.attributes["srcset"];
              if (ref.parent?.tag === "picture")
                ref.parent.children = ref.parent.children.filter(
                  (c) => !isNode(c) || c.tag !== "source",
                );
              if (
                ref.parent?.tag === "figure" &&
                (prior !== m.src || m.caption || m.credit || m.license)
              ) {
                const fig = ref.parent;
                fig.children = fig.children.filter((c) => !isNode(c) || c.tag !== "figcaption");
                if (m.caption || m.credit || m.license)
                  fig.children.push(
                    element(n.id + "cap", "figcaption", [
                      m.caption,
                      " ",
                      m.source
                        ? element(n.id + "credit", "a", [m.credit || m.license], { href: m.source })
                        : m.credit,
                      " ",
                      m.license,
                    ]),
                  );
              }
            }
            if (p.field === "href" && n.tag === "a" && !n.attributes["data-site-key"])
              n.attributes["href"] = p.value;
            if (p.field === "blank" && n.tag === "a") {
              if (p.value) {
                n.attributes["target"] = "_blank";
                n.attributes["rel"] = "noopener noreferrer";
              } else delete n.attributes["target"];
            }
            if (p.field === "src" && ["img", "video"].includes(n.tag)) {
              n.attributes["src"] = p.value;
              delete n.attributes["srcset"];
              if (ref.parent?.tag === "picture")
                ref.parent.children = ref.parent.children.filter(
                  (c) => !isNode(c) || c.tag !== "source",
                );
            }
            if (p.field === "alt" && n.tag === "img") n.attributes["alt"] = p.value;
            if (p.field === "ratio" && n.tag === "video") n.attributes["data-ratio"] = p.value;
            if (p.field === "poster" && n.tag === "video") n.attributes["poster"] = p.value;
          }
        } else if (
          op.op === "insert" &&
          (op.place === "inside"
            ? ref.container
            : !!ref.parent && ref.part === tree.refs.find((r) => r.node === ref.parent)?.part)
        ) {
          const source = op.source
            ? tree.refs.find((r) => r.addresses[scope] === op.source && r.arrange)
            : undefined;
          const original = op.snapshot ? snapshots.get(op.snapshot) : source?.node;
          if ((op.snapshot || op.source) && !original) continue;
          let child = original
            ? duplicate(original, scope + op.seed)
            : block(op.kind, scope + op.seed);
          if (op.place === "inside" && n.tag === "main" && child.tag !== "section") {
            child = element(
              "a" + hash(op.seed + "wrap"),
              "section",
              [element("a" + hash(op.seed + "inner"), "div", [child], { class: "site-frame" })],
              { class: "p-section" },
            );
          }
          child.attributes["data-ve-key"] = child.id;
          child.attributes["data-ve-created"] = op.seed;
          if (op.place === "inside") n.children.push(child);
          else ref.parent!.children.splice(at + (op.place === "before" ? 0 : 1), 0, child);
        } else if (
          op.op === "move" &&
          op.to &&
          ref.parent &&
          !["input", "textarea", "select", "summary"].includes(n.tag)
        ) {
          const destination = tree.refs.find(
            (r) => r.part === ref.part && r.addresses[scope] === op.to,
          );
          if (
            !destination ||
            destination.node === n ||
            !["inside", "before", "after"].includes(op.by)
          )
            continue;
          const parent = op.by === "inside" ? destination.node : destination.parent;
          function includes(node: Node, child: Node): boolean {
            return node === child || node.children.some((c) => isNode(c) && includes(c, child));
          }
          if (
            !parent ||
            includes(n, parent) ||
            (op.by === "inside" && !destination.container) ||
            ![
              "main",
              "section",
              "article",
              "div",
              "nav",
              "footer",
              "header",
              "aside",
              "li",
              "blockquote",
              "fieldset",
              "ul",
              "ol",
              "figure",
            ].includes(parent.tag)
          )
            continue;
          if ((parent.tag === "ol" || parent.tag === "ul") !== (n.tag === "li")) continue;
          const crossesForm = tree.refs.some(
            ({ node: form }) =>
              form.tag === "form" && form !== n && includes(form, n) !== includes(form, parent),
          );
          if (crossesForm) continue;
          ref.parent.children.splice(at, 1);
          const index =
            op.by === "inside"
              ? parent.children.length
              : parent.children.indexOf(destination.node) + (op.by === "after" ? 1 : 0);
          parent.children.splice(index, 0, n);
        } else if (ref.arrange && ref.parent && at >= 0) {
          const list = ref.parent.children;
          if (op.op === "remove") list.splice(at, 1);
          if (op.op === "copy") {
            const cloned = duplicate(n, scope + op.seed);
            if (op.detached) {
              snapshots.set(op.seed, cloned);
              continue;
            }
            cloned.attributes["data-ve-key"] = cloned.id;
            cloned.attributes["data-ve-created"] = op.seed;
            list.splice(at + 1, 0, cloned);
          }
          if (op.op === "move" && (op.by === "up" || op.by === "down")) {
            let to = at + (op.by === "up" ? -1 : 1);
            while (to >= 0 && to < list.length && typeof list[to] === "string")
              to += op.by === "up" ? -1 : 1;
            if (to >= 0 && to < list.length && isNode(list[to]!)) {
              list.splice(at, 1);
              list.splice(to, 0, n);
            }
          }
        }
      }
      if (op.op !== "edit" || op.patch.field === "rich" || op.patch.field === "slides")
        tree = index();
    }
  }
  tree = index();
  let css = "";
  for (const ref of tree.refs) {
    const n = ref.node;
    if (editor) n.attributes["data-ve-id"] = n.id;
    const rules = styles.get(n.id);
    if (!rules?.size) continue;
    n.attributes["data-ve-id"] = n.id;
    const sorted = [...rules.values()].sort(
      (a, b) =>
        ["desktop", "tablet", "mobile"].indexOf(a.device) -
        ["desktop", "tablet", "mobile"].indexOf(b.device),
    );
    for (const r of sorted) {
      const pseudo = r.state === "hover" ? ":hover" : r.state === "base" ? "" : "::" + r.state;
      const rule =
        '[data-ve-id="' +
        n.id +
        '"]' +
        pseudo +
        "{" +
        (r.state === "before" || r.state === "after" ? 'content:"";' : "") +
        cssName(r.prop) +
        ":" +
        r.value +
        "!important}";
      css +=
        r.device === "desktop"
          ? rule
          : "@media(max-width:" + (r.device === "tablet" ? "1024" : "600") + "px){" + rule + "}";
    }
  }
  for (const [part, variant] of partRules) {
    if (variant === "inherit") continue;
    if (part === "header")
      css +=
        variant === "hidden"
          ? ".site-header{display:none!important}"
          : ".site-header #site-navigation,.site-header .site-menu-toggle{display:none!important}";
    if (part === "footer")
      css +=
        variant === "hidden"
          ? ".p-footer{display:none!important}"
          : ".p-footer nav{display:none!important}.p-footer .grid{grid-template-columns:1fr!important}";
    if (part === "mobile")
      css +=
        "@media(max-width:63.99rem){" +
        (variant === "hidden"
          ? ".site-menu-toggle,#site-navigation{display:none!important}"
          : "#site-navigation .dest-nav,#site-navigation a[href='/experiences'],#site-navigation a[href='/about']{display:none!important}") +
        "}";
  }
  if (
    Object.values(layers).some((ops) =>
      ops.some((op) => op.op !== "edit" || op.patch.field === "rich"),
    )
  )
    synchronizeFaq(doc);
  return { doc, nodes: tree.nodes, roots: tree.roots, css };
}
