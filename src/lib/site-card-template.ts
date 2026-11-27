import type { CardInstance, CardLayout, SiteElement } from "./site-document";
// Classes and sizing belong to the shared design. Text, addresses, alternate text
// and semantic IDs are resolved separately for each published record.
const designAttributes = new Set([
  "class",
  "width",
  "height",
  "role",
  "viewBox",
  "fill",
  "stroke",
  "loading",
  "decoding",
  "type",
  "data-site-card",
  "data-site-bind",
]);
export function captureCard(element: SiteElement, values: string[]): CardLayout {
  values.push(element.id);
  const attributes: CardLayout["attributes"] = {};
  for (const [name, value] of Object.entries(element.attributes)) {
    if (designAttributes.has(name)) attributes[name] = value;
    else {
      attributes[name] = null;
      values.push(value);
    }
  }
  const children = element.children.map((child) => {
    if (typeof child === "string") {
      values.push(child);
      return null;
    }
    if ("reference" in child || "instance" in child)
      throw Error("Shared cards cannot contain shared page parts");
    return captureCard(child, values);
  });
  return { tag: element.tag, attributes, children };
}
export function expandCard(shape: CardLayout, card: CardInstance): SiteElement {
  let offset = 0;
  function read(layout: CardLayout): SiteElement {
    const id = card.values[offset++]!,
      attributes: Record<string, string> = {};
    for (const [name, value] of Object.entries(layout.attributes))
      attributes[name] = value ?? card.values[offset++]!;
    const children = layout.children.map((child) => (child ? read(child) : card.values[offset++]!));
    return { id, tag: layout.tag, attributes, children };
  }
  return read(shape);
}
