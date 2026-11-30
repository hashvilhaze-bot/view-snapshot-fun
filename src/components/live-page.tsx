import { FormattedText } from "./formatted-text";
import {
  Children,
  Fragment,
  cloneElement,
  createElement,
  isValidElement,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Link, useRouteContext, useRouterState } from "@tanstack/react-router";
import { hash, visualScene } from "@/lib/visual-scene";
import type { SiteDocument, SiteChild, SiteElement } from "@/lib/site-document";
import { normalizeLayers } from "@/lib/visual-rules";
import { PageHero, PageHeroMarkup, Section, Card, Accordion } from "./page";
import { FaqList } from "./renewed/faq";
import { LivePhoto } from "./live-page-parts";
// Project the editable scene back into the original React elements. Inputs keep their
// handlers, components and controlled state when editors rearrange the surrounding layout.
export function LivePage({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { chrome, item } = useRouteContext({ from: "__root__" }),
    path = useRouterState({ select: (s) => s.location.pathname }),
    id = chrome?.page?.id ?? path;
  const original = new Map<string, ReactElement<Record<string, unknown>>>(),
    propsById = new Map<string, Record<string, unknown>>();
  const main: SiteElement = { id: "n" + hash(path), tag: "main", attributes: {}, children: [] };
  function collect(items: ReactNode, parent: string): SiteChild[] {
    const out: SiteChild[] = [];
    Children.forEach(items, (child, index) => {
      if (typeof child === "string" || typeof child === "number") {
        out.push(String(child));
        return;
      }
      if (!isValidElement<Record<string, unknown>>(child)) return;
      const props = child.props,
        type = child.type,
        tag = typeof type === "string" ? type : type === Link ? "span" : "div",
        token = String(child.key ?? props["id"] ?? props["name"] ?? index);
      const key =
        parent +
        "/" +
        (typeof type === "string" ? type : type === Fragment ? "fragment" : "component") +
        ":" +
        token;
      if (type === Fragment) {
        out.push(...collect(props["children"] as ReactNode, key));
        return;
      }
      if (type === PageHero) {
        out.push(
          ...collect(
            PageHeroMarkup({ ...(props as Parameters<typeof PageHero>[0]), item }),
            key + "/hero",
          ),
        );
        return;
      }
      // These layout functions only compose markup. Expanding them exposes real grid cells
      // and controls to the editor while stateful children keep their own React identity.
      if (
        type === FormattedText ||
        type === Section ||
        type === Card ||
        type === Accordion ||
        type === FaqList ||
        type === LivePhoto
      ) {
        const markup = type as (args: Record<string, unknown>) => ReactNode;
        out.push(...collect(markup(props), key + "/layout"));
        return;
      }
      const nid = "l" + hash(key),
        attributes: Record<string, string> = { "data-editor-live": nid };
      for (const [k, v] of Object.entries(props)) {
        if (
          typeof v === "string" &&
          (k.startsWith("aria-") ||
            k.startsWith("data-") ||
            [
              "alt",
              "title",
              "placeholder",
              "href",
              "src",
              "id",
              "name",
              "type",
              "className",
            ].includes(k))
        )
          attributes[k === "className" ? "class" : k] = v;
      }
      if (typeof type !== "string") attributes["data-live-component"] = "true";
      original.set(nid, child);
      propsById.set(nid, props);
      out.push({
        id: nid,
        tag,
        attributes,
        children: collect(props["children"] as ReactNode, key),
      });
    });
    return out;
  }
  main.children = collect(children, "route" + path);
  const base: SiteDocument = {
    root: main,
    parts: { page: main },
    cards: {},
    template: "כלי תכנון",
    path,
  };
  const layers = normalizeLayers(chrome?.page?.layers ?? {}),
    scene = Object.keys(layers).length ? visualScene(base, id, "page", layers) : null;
  function render(n: SiteChild): ReactNode {
    if (typeof n === "string") return n;
    if (!("tag" in n)) return null;
    const originalElement = original.get(n.id),
      props = propsById.get(n.id) ?? {},
      attrs: Record<string, unknown> = { key: n.id };
    for (const [k, v] of Object.entries(n.attributes)) {
      if (k === "data-live-component") continue;
      const name = k === "class" ? "className" : k === "for" ? "htmlFor" : k;
      if (k === "style" || k === "value" || k === "checked") continue;
      attrs[name] = v;
    }
    const items = n.children.map(render);
    if (originalElement) {
      if (!ready && ["button", "input", "textarea", "select"].includes(n.tag))
        attrs["disabled"] = true;
      if (typeof originalElement.type !== "string") {
        const wrapperProps: Record<string, unknown> = {
          key: n.id,
          "data-editor-live": n.id,
          style: { display: "contents" },
        };
        if (attrs["data-ve-id"]) wrapperProps["data-ve-id"] = attrs["data-ve-id"];
        return createElement(
          n.tag,
          wrapperProps,
          props["children"] !== undefined
            ? cloneElement(originalElement, {}, ...items)
            : originalElement,
        );
      }
      return props["children"] !== undefined || items.length
        ? cloneElement(originalElement, attrs, ...items)
        : cloneElement(originalElement, attrs);
    }
    if (["img", "input", "hr", "br", "source"].includes(n.tag)) return createElement(n.tag, attrs);
    return createElement(n.tag, attrs, ...items);
  }
  return (
    <>
      {scene?.css && <style>{scene.css}</style>}
      {(scene?.doc.parts.page ?? main).children.map(render)}
    </>
  );
}
