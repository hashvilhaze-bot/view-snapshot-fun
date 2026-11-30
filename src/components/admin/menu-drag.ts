import type { PointerEvent as ReactPointerEvent } from "react";
import { menuKey, type MenuRow, type Placement } from "./menu-order";
import type { MenuItem } from "@/lib/site-controls";

export function startMenuDrag(
  event: ReactPointerEvent<HTMLButtonElement>,
  items: MenuItem[],
  source: MenuRow,
  drop: (to: MenuRow, place: Placement) => void,
) {
  if (event.button !== 0 || !event.isPrimary) return;
  const button = event.currentTarget;
  const tree = button.closest("[data-menu-tree]");
  if (!tree) return;
  const pointer = event.pointerId;
  const rows = new Map<string, MenuRow>();
  for (const item of items) {
    rows.set(menuKey(item), { item, parent: null });
    if ("children" in item)
      for (const child of item.children) rows.set(menuKey(child), { item: child, parent: item });
  }
  const startX = event.clientX,
    startY = event.clientY;
  let x = startX,
    y = startY,
    dragging = false,
    frame = 0;
  let mark: HTMLElement | null = null;
  function locate() {
    const hit = document.elementFromPoint(x, y);
    const row = hit?.closest<HTMLElement>("[data-menu-row]");
    if (!row || !tree?.contains(row)) return;
    const to = rows.get(row.dataset["menuRow"]!);
    if (!to || to.item === source.item) return;
    const summary = hit?.closest<HTMLElement>(".control-submenu > summary");
    const inside = summary && "children" in to.item && "href" in source.item;
    const group = inside && "children" in to.item ? to.item : to.parent;
    if (group && "children" in source.item) return;
    if (group !== source.parent && (group?.children.length ?? items.length) >= 40) return;
    const bounds = row.getBoundingClientRect();
    const place: Placement = inside
      ? "inside"
      : y < bounds.top + bounds.height / 2
        ? "before"
        : "after";
    return { to, place, element: inside ? summary : row };
  }
  function paint() {
    if (mark) delete mark.dataset["menuDrop"];
    const result = locate();
    mark = result?.element ?? null;
    if (result) result.element.dataset["menuDrop"] = result.place;
  }
  function scroll() {
    const edge = 64;
    const speed =
      y < edge
        ? -Math.min(16, (edge - y) / 3)
        : y > innerHeight - edge
          ? Math.min(16, (y - innerHeight + edge) / 3)
          : 0;
    if (speed) {
      window.scrollBy(0, speed);
      paint();
    }
    frame = requestAnimationFrame(scroll);
  }
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  function finish() {
    listeners.abort();
    if (mark) delete mark.dataset["menuDrop"];
    cancelAnimationFrame(frame);
    button.removeAttribute("data-dragging");
    if (button.hasPointerCapture(pointer)) button.releasePointerCapture(pointer);
  }
  button.setPointerCapture(pointer);
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId !== pointer) return;
      x = e.clientX;
      y = e.clientY;
      if (!dragging) {
        if (Math.hypot(x - startX, y - startY) < 5) return;
        dragging = true;
        button.setAttribute("data-dragging", "");
        frame = requestAnimationFrame(scroll);
      }
      paint();
    },
    options,
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId !== pointer) return;
      x = e.clientX;
      y = e.clientY;
      const dest = dragging && locate();
      finish();
      if (dest) {
        if (dest.place === "inside") dest.element.closest("details")?.setAttribute("open", "");
        drop(dest.to, dest.place);
      }
    },
    options,
  );
  const cancel = (e: PointerEvent) => {
    if (e.pointerId === pointer) finish();
  };
  document.addEventListener("lostpointercapture", cancel, options);
  document.addEventListener("pointercancel", cancel, options);
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") finish();
    },
    options,
  );
  window.addEventListener("blur", finish, options);
}
