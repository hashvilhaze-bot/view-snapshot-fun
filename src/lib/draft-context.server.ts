import { AsyncLocalStorage } from "node:async_hooks";
import type { Publication } from "./library";
export interface PrivateDraft {
  path: string;
  item: Extract<Publication, { state: "published" }>;
}
export const draftContext = new AsyncLocalStorage<PrivateDraft>();
