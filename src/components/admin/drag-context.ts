import { createContext, useContext } from "react";
import type { DragItem, Placement } from "@/lib/visual-drag";
export const DragContext = createContext<(item: DragItem, id: string, place: Placement) => void>(
  () => {},
);
export const useDropElement = () => useContext(DragContext);
