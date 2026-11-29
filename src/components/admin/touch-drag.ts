import type { DragItem, Placement } from "@/lib/visual-drag";
import { placement } from "@/lib/visual-drag";
import type { Scene } from "@/lib/visual-scene";
export function touchDrag(
  event: React.PointerEvent<HTMLElement>,
  item: DragItem,
  scene: Scene,
  drop: (item: DragItem, to: string, place: Placement) => void,
) {
  if (event.pointerType === "mouse") return;
  const grip = event.currentTarget,
    id = event.pointerId,
    doc = grip.ownerDocument;
  grip.setPointerCapture(id);
  let moved = false,
    mark: HTMLElement | null = null;
  const x = event.clientX,
    y = event.clientY;
  function locate(e: PointerEvent) {
    let at = doc.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null,
      py = e.clientY;
    if (at instanceof HTMLIFrameElement && at.classList.contains("ve-editor-frame")) {
      const rect = at.getBoundingClientRect(),
        scale = rect.width / at.offsetWidth;
      py = (e.clientY - rect.top) / scale;
      at = at.contentDocument?.elementFromPoint(
        (e.clientX - rect.left) / scale,
        py,
      ) as HTMLElement | null;
    }
    const el = at?.closest<HTMLElement>("[data-layer-id],[data-ve-id]"),
      n = el && scene.nodes[el.dataset["layerId"] ?? el.dataset["veId"]!];
    return el && n ? { el, n, place: placement(n, el.getBoundingClientRect(), py) } : null;
  }
  function clear() {
    if (mark) {
      delete mark.dataset["drop"];
      delete mark.dataset["veDrop"];
      mark = null;
    }
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== id || Math.hypot(e.clientX - x, e.clientY - y) < 6) return;
    moved = true;
    clear();
    const dest = locate(e);
    if (dest) {
      mark = dest.el;
      mark.dataset["drop"] = dest.place;
      mark.dataset["veDrop"] = dest.place;
    }
  }
  function end(e: PointerEvent) {
    if (e.pointerId !== id) return;
    clear();
    grip.removeEventListener("pointermove", move);
    grip.removeEventListener("pointerup", end);
    grip.removeEventListener("pointercancel", end);
    if (e.type === "pointerup" && moved) {
      const dest = locate(e);
      if (dest) drop(item, dest.n.id, dest.place);
      grip.addEventListener(
        "click",
        (s) => {
          s.preventDefault();
          s.stopImmediatePropagation();
        },
        { capture: true, once: true },
      );
    }
  }
  grip.addEventListener("pointermove", move);
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
}
