import type { LibraryDoc } from "./library";
import { defaultHomeDescription, defaultHomeTitle, siteName } from "./site-controls";
export function concise(text: string, max: number) {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s
    .slice(0, max - 1)
    .replace(/\s+\S*$/, "")
    .trim();
  const sentence = cut.search(/[.!?][^.!?]*$/);
  return sentence >= max * 0.6 ? cut.slice(0, sentence + 1) : cut.replace(/[,.:׃|–-]+$/, "") + "…";
}
export function suggest(doc: LibraryDoc, origin: string, fallback: string) {
  const home = doc.path === "/";
  const title = doc.title.trim().replace(/\s*\|\s*השביל הזה$/, "");
  const snippet = doc.summary.trim() || doc.fields["quickAnswer"] || doc.fields["teaser"] || "";
  const paragraphs = doc.sections
    .flatMap((s) => s.blocks)
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0);
  const phrase = home ? "טיולים אישיים וטרקים בנפאל" : concise(title, 80);
  const image =
    doc.presentation?.cover?.src ||
    doc.presentation?.gallery?.[0]?.src ||
    doc.sections
      .flatMap((s) => s.blocks)
      .flatMap((b) =>
        typeof b !== "string" && "type" in b && b.type === "image" && b.src ? [b.src] : [],
      )[0] ||
    fallback;
  return {
    title: home
      ? defaultHomeTitle
      : title
        ? concise(title, 57 - siteName.length) + " | " + siteName
        : "",
    description: home
      ? defaultHomeDescription
      : concise(
          [snippet, ...(snippet.length < 70 ? paragraphs : [])].filter(Boolean).join(" "),
          155,
        ),
    focus: phrase,
    canonical: /^\/(?!\/)/.test(doc.path) ? origin + doc.path : "",
    image: image.startsWith("/") ? origin + image : image,
  };
}
export function fillGaps<T extends Record<string, unknown>>(
  current: T,
  defaults: Record<string, string>,
) {
  return {
    ...current,
    ...Object.fromEntries(
      Object.entries(defaults).filter(([k, v]) => v && !String(current[k] ?? "").trim()),
    ),
  };
}
