import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SiteDocument } from "@/lib/site-document";
import { renderSiteDocument } from "@/lib/site-html";
import type { Scene } from "@/lib/visual-scene";
import { useDropElement } from "./drag-context";
import { readDrag, writeDrag, placement, dragType } from "@/lib/visual-drag";

function key(n: Node) {
  return n.nodeType === 1 ? (n as Element).getAttribute("data-site-node") : null;
}
function sync(old: Node, next: Node) {
  if (old.isEqualNode(next)) return;
  if (old.nodeType !== next.nodeType || old.nodeName !== next.nodeName) {
    old.parentNode?.replaceChild(old.ownerDocument!.importNode(next, true), old);
    return;
  }
  if (old.nodeType !== 1) {
    old.nodeValue = next.nodeValue;
    return;
  }
  const a = old as Element,
    b = next as Element;
  for (const attr of Array.from(a.attributes))
    if (!b.hasAttribute(attr.name)) a.removeAttribute(attr.name);
  for (const attr of Array.from(b.attributes))
    if (a.getAttribute(attr.name) !== attr.value) a.setAttribute(attr.name, attr.value);
  const keyed = new Map(Array.from(a.childNodes).map((n) => [key(n), n]));
  let cursor = a.firstChild;
  for (const child of Array.from(b.childNodes)) {
    const id = key(child);
    const node = id ? keyed.get(id) : cursor && !key(cursor) ? cursor : null;
    if (node) {
      if (node !== cursor) a.insertBefore(node, cursor);
      sync(node, child);
      cursor = node.nextSibling;
    } else {
      a.insertBefore(a.ownerDocument.importNode(child, true), cursor);
    }
  }
  while (cursor) {
    const following = cursor.nextSibling;
    a.removeChild(cursor);
    cursor = following;
  }
}
export function VisualFrame({
  base,
  stageId,
  onDay,
  scene,
  selected,
  device,
  select,
  openMenu,
  dismissMenu,
  frameRef,
}: {
  base: SiteDocument;
  stageId: string;
  onDay: (s: string) => void;
  scene: Scene;
  selected: string | null;
  device: number;
  select: (id: string) => void;
  openMenu: (id: string, x: number, y: number) => void;
  dismissMenu: () => void;
  frameRef: React.RefObject<HTMLIFrameElement | null>;
}) {
  const host = useRef<HTMLDivElement>(null),
    [available, width] = useState(0),
    [loaded, setLoaded] = useState(0),
    [windowHeight, setWindowHeight] = useState(() => window.innerHeight);
  const dropElement = useDropElement();
  const [initial] = useState(() => renderSiteDocument(base, { preview: true }));
  const current = useMemo(() => renderSiteDocument(scene.doc, { preview: true }), [scene]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const r = new ResizeObserver((v) => width(v[0]!.contentRect.width));
    r.observe(el);
    return () => r.disconnect();
  }, []);
  useLayoutEffect(() => {
    const d = frameRef.current?.contentDocument;
    if (!d?.body || !loaded) return;
    const next = new DOMParser().parseFromString(current, "text/html");
    next.body.removeAttribute("inert");
    sync(d.body, next.body);
    for (const el of d.querySelectorAll<HTMLElement>("[data-ve-id]"))
      el.draggable = !!scene.nodes[el.dataset["veId"]!]?.canMove;
    let style = d.getElementById("ve-rules");
    if (!style) {
      style = d.createElement("style");
      style.id = "ve-rules";
      d.head.append(style);
    }
    style.textContent = scene.css + " iframe.site-video{pointer-events:none}";
  }, [current, scene, loaded, frameRef]);
  useLayoutEffect(() => {
    const d = frameRef.current?.contentDocument;
    const tabs = Array.from(
      d?.querySelectorAll<HTMLButtonElement>(".route-days [data-stage-id]") ?? [],
    );
    if (!d || !tabs.length) return;
    const i = Math.max(
      0,
      tabs.findIndex((t) => t.dataset["stageId"] === stageId),
    );
    tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", String(i === j));
      t.tabIndex = i === j ? 0 : -1;
    });
    d.querySelectorAll<HTMLElement>(".route-card [role=tabpanel]").forEach(
      (s, j) => (s.hidden = i !== j),
    );
    d.querySelectorAll<HTMLButtonElement>(".route-arrows button").forEach(
      (b, j) => (b.disabled = j === 0 ? i === 0 : i === tabs.length - 1),
    );
    const rail = tabs[i]?.parentElement,
      active = tabs[i];
    if (active && rail)
      rail.scrollLeft +=
        active.getBoundingClientRect().left -
        rail.getBoundingClientRect().left +
        (active.offsetWidth - rail.clientWidth) / 2;
  }, [current, scene, loaded, stageId, frameRef]);
  useLayoutEffect(() => {
    const d = frameRef.current?.contentDocument;
    if (!d?.head || !loaded) return;
    let style = d.getElementById("ve-cursor");
    if (!style) {
      style = d.createElement("style");
      style.id = "ve-cursor";
      d.head.append(style);
    }
    style.textContent =
      "[data-ve-drop=before]{box-shadow:inset 0 4px #b45828!important}[data-ve-drop=after]{box-shadow:inset 0 -4px #b45828!important}[data-ve-drop=inside]{outline:3px dashed #b45828!important}[data-ve-id]{cursor:crosshair} [data-ve-id]:hover:not(:has([data-ve-id]:hover)){outline:2px dashed #b66336;outline-offset:-2px}" +
      (selected
        ? '[data-ve-id="' +
          selected +
          '"]{outline:3px solid #ac5429!important;outline-offset:-3px!important}'
        : "");
  }, [selected, loaded, frameRef]);
  useEffect(() => {
    const d = frameRef.current?.contentDocument;
    if (!d || !loaded) return;
    const stop = (e: Event) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const click = (e: Event) => {
      stop(e);
      dismissMenu();
      const target = e.target as HTMLElement | null;
      const day = target?.closest?.<HTMLButtonElement>(".route-days button,.route-arrows button");
      if (day) {
        const tabs = Array.from(d.querySelectorAll<HTMLButtonElement>(".route-days button"));
        const index = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
        const next =
          day.dataset["stageId"] ??
          tabs[index + (day === day.parentElement?.firstElementChild ? -1 : 1)]?.dataset["stageId"];
        if (next) onDay(next);
        return;
      }
      const embedded =
        target &&
        Array.from(target.children).find(
          (x) =>
            x.matches("iframe.site-video") &&
            "clientX" in e &&
            (() => {
              const rect = x.getBoundingClientRect();
              const event = e as MouseEvent;
              return (
                rect.left <= event.clientX &&
                event.clientX <= rect.right &&
                rect.top <= event.clientY &&
                event.clientY <= rect.bottom
              );
            })(),
        );
      const id = (embedded || target)?.closest?.("[data-ve-id]")?.getAttribute("data-ve-id");
      if (id) select(id);
    };
    const context = (e: MouseEvent | KeyboardEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-ve-id]");
      const iframe = frameRef.current;
      if (!el || !iframe) return;
      stop(e);
      const box = iframe.getBoundingClientRect();
      const scale = box.width / iframe.offsetWidth;
      const point = el.getBoundingClientRect();
      const x = "clientX" in e && e.button === 2 ? e.clientX : point.right;
      const y = "clientY" in e && e.button === 2 ? e.clientY : point.top;
      openMenu(el.dataset["veId"]!, box.left + x * scale, box.top + y * scale);
    };
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const exit = frameRef.current
          ?.closest(".ve-workspace")
          ?.querySelector<HTMLButtonElement>(".ve-exit:not(:disabled)");
        if (exit) {
          e.preventDefault();
          exit.focus();
        }
        return;
      }
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) return context(e);
      if (e.key === "Enter" || e.key === " ") {
        click(e);
      }
    };
    d.addEventListener("contextmenu", context, true);
    for (const event of ["submit", "auxclick"]) d.addEventListener(event, stop, true);
    d.addEventListener("click", click, true);
    d.addEventListener("keydown", keydown, true);
    return () => {
      d.removeEventListener("contextmenu", context, true);
      for (const event of ["submit", "auxclick"]) d.removeEventListener(event, stop, true);
      d.removeEventListener("click", click, true);
      d.removeEventListener("keydown", keydown, true);
    };
  }, [select, openMenu, dismissMenu, loaded, frameRef, onDay]);
  useEffect(() => {
    const d = frameRef.current?.contentDocument;
    if (!d || !loaded) return;
    const target = (e: DragEvent) =>
      (e.target as Element | null)?.closest<HTMLElement>("[data-ve-id]");
    const clear = () =>
      d
        .querySelectorAll<HTMLElement>("[data-ve-drop]")
        .forEach((el) => delete el.dataset["veDrop"]);
    function start(e: DragEvent) {
      const el = target(e)?.closest<HTMLElement>("[draggable=true]");
      if (!el) {
        e.preventDefault();
        return;
      }
      writeDrag(e, { node: el.dataset["veId"]! });
    }
    function over(e: DragEvent) {
      if (!e.dataTransfer?.types.includes(dragType)) return;
      const el = target(e),
        n = el && scene.nodes[el.dataset["veId"]!];
      if (!el || !n) return;
      e.preventDefault();
      clear();
      el.dataset["veDrop"] = placement(n, el.getBoundingClientRect(), e.clientY);
    }
    function drop(e: DragEvent) {
      const item = readDrag(e.dataTransfer),
        el = target(e),
        n = el && scene.nodes[el.dataset["veId"]!];
      clear();
      if (!item || !el || !n) return;
      e.preventDefault();
      dropElement(item, n.id, placement(n, el.getBoundingClientRect(), e.clientY));
    }
    d.addEventListener("dragstart", start);
    d.addEventListener("dragover", over);
    d.addEventListener("drop", drop);
    d.addEventListener("dragend", clear);
    d.addEventListener("dragleave", clear);
    return () => {
      d.removeEventListener("dragstart", start);
      d.removeEventListener("dragover", over);
      d.removeEventListener("drop", drop);
      d.removeEventListener("dragend", clear);
      d.removeEventListener("dragleave", clear);
    };
  }, [dropElement, scene, loaded, frameRef]);
  useEffect(() => {
    const resize = () => setWindowHeight(window.innerHeight);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const screenHeight =
    window.innerWidth <= 740
      ? Math.min(windowHeight * 0.43, 400)
      : Math.min(700, Math.max(390, device === 390 ? 650 : available * 0.68));
  const scale = Math.min(1, (available || device) / device);
  useLayoutEffect(() => {
    const win = frameRef.current?.contentWindow;
    if (!win || !selected) return;
    const id = requestAnimationFrame(() => {
      const pick = win.document.querySelector('[data-ve-id="' + selected + '"]');
      if (!pick) return;
      const box = pick.getBoundingClientRect();
      if (
        box.height &&
        box.height < win.innerHeight &&
        (box.top < 0 || box.bottom > win.innerHeight)
      )
        win.scrollBy({ top: box.top - (win.innerHeight - box.height) / 2, behavior: "instant" });
    });
    return () => cancelAnimationFrame(id);
  }, [device, screenHeight, selected, frameRef]);
  return (
    <div className="ve-canvas" ref={host}>
      <div className="ve-screen" style={{ width: device * scale, height: screenHeight }}>
        <iframe
          className="ve-editor-frame"
          ref={frameRef}
          title="משטח העריכה החזותית"
          sandbox="allow-same-origin"
          srcDoc={initial}
          onLoad={() => setLoaded((n) => n + 1)}
          style={{ width: device, height: screenHeight / scale, transform: "scale(" + scale + ")" }}
        />
      </div>
    </div>
  );
}
