import type { LibraryDoc } from "../library";
import type { RichSpan } from "../inline-text";
export type ArticleChapter = LibraryDoc["sections"][number];
export type JournalBody = {
  intro: string[];
  introFormats?: (RichSpan[] | null)[] | undefined;
  sections: ArticleChapter[];
};
const loaders: Record<string, () => Promise<{ default: JournalBody }>> = {
  "nepal-planning": () => import("./nepal-planning.json"),
  "nepal-close-up": () => import("./nepal-close-up.json"),
  himalayas: () => import("./himalayas.json"),
};
export async function loadJournal(slug: string) {
  return (await loaders[slug]?.())?.default;
}
