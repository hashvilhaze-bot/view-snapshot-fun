import { richChildren } from "./visual-scene";
import { storedRuns, type RichSpan } from "./inline-text";
import type { SiteDocument, SiteElement as El, SiteChild } from "./site-document";
import { blankMeta } from "./photo-meta";
import { PUBLIC_ORIGIN } from "./public-meta";
import { isFaqGroup, synchronizeFaq } from "./visual-faq";
import type { Inventory, Picture, Presentation } from "./page-presentation";
const children = (n: El) => n.children.filter((v): v is El => typeof v !== "string" && "tag" in v);
const words = (n: El): string =>
  n.children
    .map((c) => (typeof c === "string" ? c : "tag" in c ? words(c) : ""))
    .join("")
    .trim();
const node = (
  id: string,
  tag: string,
  children: SiteChild[] = [],
  attributes: Record<string, string> = {},
): El => ({ id, tag, children, attributes });
function rich(id: string, value: string, runs?: RichSpan[]) {
  const valid = storedRuns(value, runs);
  if (!valid) return [value];
  let index = 0;
  return valid.flatMap((run) =>
    run.text
      .split("\n")
      .flatMap((part, i) => [
        ...(i ? [node(id + "br" + index++, "br")] : []),
        ...richChildren(id + "s" + index++, [{ ...run, text: part }]),
      ]),
  );
}
type Slot = { el: El; parent: El };
function mapPage(doc: SiteDocument) {
  const all: Slot[] = [],
    root = doc.parts.page;
  function walk(el: El) {
    for (const child of children(el)) {
      all.push({ el: child, parent: el });
      walk(child);
    }
  }
  if (root) walk(root);
  const slot = (role: string) => all.filter((v) => v.el.attributes["data-editor-photo"] === role);
  const cover = slot("cover")[0],
    gallery = slot("gallery"),
    faqs = all.filter((v) => isFaqGroup(v.el));
  return { root, all, cover, gallery, faqs };
}
function picture(entry: Slot): Picture {
  const n = entry.el,
    img = n.tag === "img" ? n : children(n).find((c) => c.tag === "img")!,
    cap = children(n).find((c) => c.tag === "figcaption");
  const links: El[] = [];
  function gather(x: El) {
    if (x.tag === "a") links.push(x);
    children(x).forEach(gather);
  }
  if (cap) gather(cap);
  return {
    ...blankMeta(),
    id: img?.id ?? n.id,
    src: img?.attributes["src"] ?? "",
    alt: img?.attributes["alt"] ?? "",
    title: img?.attributes["title"] ?? "",
    description: img?.attributes["aria-description"] ?? "",
    caption:
      cap?.children
        .filter((c): c is string => typeof c === "string")
        .join("")
        .trim() ?? "",
    credit: links[0] ? words(links[0]) : "",
    source: links[0]?.attributes["href"] ?? "",
    license: links[1] ? words(links[1]) : "",
    licenseUrl: links[1]?.attributes["href"] ?? "",
  };
}
export function inventoryFor(doc: SiteDocument): Inventory {
  const { cover, gallery, faqs } = mapPage(doc);
  return {
    cover: cover ? picture(cover) : null,
    gallery: gallery.map(picture),
    faq: faqs.flatMap(({ el }) =>
      children(el)
        .filter((c) => c.tag === "details")
        .map((d) => ({
          id: d.id,
          question: children(d)
            .filter((c) => c.tag === "summary")
            .map(words)
            .join(""),
          answer: children(d)
            .filter((c) => c.tag !== "summary")
            .map(words)
            .join("\n"),
        })),
    ),
  };
}
export function applyPageAssets(doc: SiteDocument, settings: Presentation) {
  const { root, all, cover, gallery, faqs } = mapPage(doc);
  if (!root) return;
  const remove = ({ el, parent }: Slot) => {
    parent.children = parent.children.filter((c) => c !== el);
  };
  function figure(p: Picture, role: string, old?: Slot) {
    if (old && JSON.stringify(picture(old)) === JSON.stringify(p)) return old.el;
    const id = "mp" + p.id,
      oldImg =
        old && (old.el.tag === "img" ? old.el : children(old.el).find((c) => c.tag === "img"));
    const attr = {
      ...oldImg?.attributes,
      src: p.src,
      alt: p.decorative ? "" : p.alt,
      title: p.title,
      "aria-description": p.description,
      "data-content-control": role,
    };
    if (oldImg?.attributes["src"] !== p.src) {
      delete (attr as Record<string, string>)["srcset"];
      delete (attr as Record<string, string>)["sizes"];
    }
    const img = node(oldImg?.id ?? id + "im", "img", [], attr);
    const label: SiteChild[] = rich(id + "caption", p.caption, p.captionRich);
    if (p.credit)
      label.push(" ", p.source ? node(id + "by", "a", [p.credit], { href: p.source }) : p.credit);
    if (p.license)
      label.push(
        " · ",
        p.licenseUrl ? node(id + "lic", "a", [p.license], { href: p.licenseUrl }) : p.license,
      );
    return node(
      old?.el.tag === "figure" ? old.el.id : id,
      "figure",
      [img, ...(label.some(Boolean) ? [node(id + "cap", "figcaption", label)] : [])],
      {
        class: old?.el.tag === "figure" ? (old.el.attributes["class"] ?? "cms-photo") : "cms-photo",
        ...(p.size ? { "data-media-size": p.size } : {}),
        "data-editor-photo": role,
        "data-content-control": role,
      },
    );
  }
  const holder =
    all.find(
      (v) => v.el.tag === "article" && v.el.attributes["class"]?.match(/journal|short-article/),
    )?.el ?? root;
  function append(el: El) {
    const index = holder.children.findIndex(
      (c) =>
        typeof c !== "string" &&
        "tag" in c &&
        /related|archive-section/.test(c.attributes["class"] ?? ""),
    );
    holder.children.splice(index < 0 ? holder.children.length : index, 0, el);
  }
  if (settings.cover !== undefined) {
    const p = settings.cover;
    if (p?.src) {
      const el = figure(p, "cover", cover);
      if (cover) cover.parent.children.splice(cover.parent.children.indexOf(cover.el), 1, el);
      else {
        const hero = all.find((v) => v.el.tag === "h1")?.parent;
        if (hero) hero.children.push(el);
        else holder.children.unshift(el);
      }
      const head = children(doc.root).find((x) => x.tag === "head");
      if (head) {
        if (!settingsHasShare(doc))
          head.children = head.children.filter(
            (x) =>
              typeof x === "string" ||
              !("tag" in x) ||
              !x.attributes["property"]?.startsWith("og:image:"),
          );
        for (const x of children(head)) {
          if (
            x.tag === "meta" &&
            (x.attributes["property"] === "og:image" || x.attributes["name"] === "twitter:image") &&
            !settingsHasShare(doc)
          )
            x.attributes["content"] = new URL(p.src, PUBLIC_ORIGIN).href;
          if (x.tag === "script" && x.attributes["type"] === "application/ld+json") {
            try {
              const ld = JSON.parse(words(x));
              if (ld["@type"] === "Article") {
                ld.image = new URL(p.src, PUBLIC_ORIGIN).href;
                x.children = [JSON.stringify(ld).replaceAll("<", "\\u003c")];
              }
            } catch {
              /* other structured data */
            }
          }
        }
      }
    } else if (cover) remove(cover);
  }
  if (settings.gallery !== undefined) {
    const byId = new Map(gallery.map((s) => [picture(s).id, s])),
      items = settings.gallery.filter((p) => p.src);
    // Keep original inline photo positions within magazine chapters; insert extras after the last slot.
    gallery.forEach((slot, i) => {
      const p = items[i];
      if (p) {
        const el = figure(p, "gallery", byId.get(p.id));
        slot.parent.children.splice(slot.parent.children.indexOf(slot.el), 1, el);
        if (i === gallery.length - 1 && items.length > gallery.length)
          slot.parent.children.splice(
            slot.parent.children.indexOf(el) + 1,
            0,
            ...items.slice(i + 1).map((v) => figure(v, "gallery")),
          );
      } else remove(slot);
    });
    if (!gallery.length && items.length)
      append(
        node(
          "mpgallery",
          "section",
          [
            node("mpgt", "h2", ["גלריית תמונות"], { class: "p-h2" }),
            node(
              "mpgrid",
              "div",
              items.map((p) => figure(p, "gallery")),
              { class: "archive-grid" },
            ),
          ],
          { class: "site-frame p-section", "data-content-control": "gallery" },
        ),
      );
  }
  if (settings.faq !== undefined) {
    const originals = new Map(faqs.flatMap((f) => children(f.el)).map((e) => [e.id, e]));
    const entries = settings.faq
      .filter((q) => q.question.trim() && q.answer.trim())
      .map((q) => {
        const existing = originals.get(q.id);
        if (
          existing &&
          !q.answerRich &&
          children(existing)
            .filter((c) => c.tag === "summary")
            .map(words)
            .join("") === q.question &&
          children(existing)
            .filter((c) => c.tag !== "summary")
            .map(words)
            .join("\n") === q.answer
        )
          return existing;
        return node(
          "mq" + q.id,
          "details",
          [
            node("mq" + q.id + "q", "summary", [q.question]),
            node("mq" + q.id + "a", "div", rich("mq" + q.id + "answer", q.answer, q.answerRich), {
              class: "faq-response",
            }),
          ],
          { class: "p-rule", "data-content-control": "faq" },
        );
      });
    if (faqs.length) {
      faqs[0]!.el.children = entries;
      faqs.slice(1).forEach(remove);
    } else if (entries.length)
      append(
        node(
          "mpfaq",
          "section",
          [
            node("mpft", "h2", ["שאלות ותשובות"], { class: "p-h2" }),
            node("mpfq", "div", entries, { class: "site-faq" }),
          ],
          { class: "site-frame p-section", "data-content-control": "faq" },
        ),
      );
    synchronizeFaq(doc);
  }
}
function settingsHasShare(doc: SiteDocument) {
  return doc.parts.page?.attributes["data-explicit-share"] === "true";
}
