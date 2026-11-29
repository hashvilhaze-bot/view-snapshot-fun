import type { PickNode } from "./visual-scene";
import { blockKinds } from "./visual-rules";
export type DragItem =
  { node: string } | { kind: (typeof blockKinds)[number]; source?: string | undefined };
export type Placement = "inside" | "before" | "after";
export const dragType = "application/x-hashvil-element";
export function writeDrag(e: DragEvent | React.DragEvent, item: DragItem) {
  e.dataTransfer?.setData(dragType, JSON.stringify(item));
}
export function readDrag(d: DataTransfer | null): DragItem | null {
  try {
    const item = JSON.parse(d?.getData(dragType) ?? "");
    return typeof item.node === "string" || blockKinds.includes(item.kind) ? item : null;
  } catch {
    return null;
  }
}
export function placement(n: PickNode, r: DOMRect, y: number): Placement {
  const f = (y - r.top) / Math.max(r.height, 1);
  return n.canInsert && f > 0.25 && f < 0.75 ? "inside" : f < 0.5 ? "before" : "after";
}
export const isDescendant = (node: PickNode, ancestor: string, nodes: Record<string, PickNode>) => {
  let p: PickNode | undefined = node;
  while (p) {
    if (p.id === ancestor) return true;
    p = p.parent ? nodes[p.parent] : undefined;
  }
  return false;
};
