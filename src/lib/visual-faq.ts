import type { SiteDocument, SiteElement } from "./site-document";
const elements = (n: SiteElement) =>
  n.children.filter((v): v is SiteElement => typeof v !== "string" && "tag" in v);
function containsField(n: SiteElement): boolean {
  return ["form", "input", "select", "textarea"].includes(n.tag) || elements(n).some(containsField);
}
export function isFaqGroup(n: SiteElement): boolean {
  return !!n.attributes["class"]?.split(" ").includes("site-faq") && !containsField(n);
}
const text = (n: SiteElement): string =>
  n.tag === "br"
    ? "\n"
    : n.children.map((c) => (typeof c === "string" ? c : "tag" in c ? text(c) : "")).join("");
export function synchronizeFaq(doc: SiteDocument) {
  const page = doc.parts.page,
    head = elements(doc.root).find((n) => n.tag === "head");
  if (!page || !head) return;
  const questions: {
    "@type": "Question";
    name: string;
    acceptedAnswer: { "@type": "Answer"; text: string };
  }[] = [];
  function walk(n: SiteElement, faq = false) {
    faq ||= isFaqGroup(n);
    if (n.tag === "details" && faq) {
      const nodes = elements(n),
        q = nodes.find((c) => c.tag === "summary"),
        answer = nodes
          .filter((c) => c !== q)
          .map(text)
          .join(" ");
      if (q && answer.trim())
        questions.push({
          "@type": "Question",
          name: text(q).trim(),
          acceptedAnswer: { "@type": "Answer", text: answer.trim() },
        });
      return;
    }
    elements(n).forEach((c) => walk(c, faq));
  }
  walk(page);
  const existing = elements(head).find((n) => {
    if (n.tag !== "script" || n.attributes["type"] !== "application/ld+json") return false;
    try {
      return JSON.parse(text(n))["@type"] === "FAQPage";
    } catch {
      return false;
    }
  });
  if (!questions.length) {
    if (existing) head.children = head.children.filter((n) => n !== existing);
    return;
  }
  const target = existing ?? {
    id: "visualFaq",
    tag: "script",
    attributes: { type: "application/ld+json" },
    children: [],
  };
  target.children = [
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: questions,
    }).replaceAll("<", "\\u003c"),
  ];
  if (!existing) head.children.push(target);
}
