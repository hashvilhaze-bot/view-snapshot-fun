export const ratios = ["auto", "16/9", "9/16", "4/3", "1/1", "21/9"] as const;
export type Ratio = (typeof ratios)[number];
export const ratioNames: Record<Ratio, string> = {
  auto: "אוטומטי",
  "16/9": "רוחב 16:9",
  "9/16": "אורך 9:16",
  "4/3": "קלאסי 4:3",
  "1/1": "ריבוע 1:1",
  "21/9": "קולנוע 21:9",
};
// Only generate embed URLs from recognized IDs. A pasted URL never becomes an iframe src directly.
export function embedVideo(value: string) {
  if (!value.startsWith("https://")) return;
  try {
    const u = new URL(value);
    if (u.port || u.username || u.password) return;
    const host = u.hostname.replace(/^www\./, "");
    const bits = u.pathname.split("/").filter(Boolean);
    if (
      [
        "youtube.com",
        "m.youtube.com",
        "youtu.be",
        "youtube-nocookie.com",
        "music.youtube.com",
      ].includes(host)
    ) {
      const id =
        host === "youtu.be"
          ? bits[0]
          : bits[0] === "watch"
            ? u.searchParams.get("v")
            : ["shorts", "embed", "live"].includes(bits[0] ?? "")
              ? bits[1]
              : null;
      if (id && /^[\w-]{11}$/.test(id))
        return {
          url: "https://www.youtube-nocookie.com/embed/" + id,
          ratio: bits[0] === "shorts" ? "9/16" : "16/9",
          provider: "YouTube",
        };
    } else if (host === "vimeo.com" || host === "player.vimeo.com") {
      const parts = u.pathname.match(
        /^\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{1,14})(?:\/([\da-zA-Z]{5,64}))?\/?$/,
      );
      if (!parts) return;
      const h = parts[2] || u.searchParams.get("h");
      if (h && !/^[a-zA-Z0-9]{5,64}$/.test(h)) return;
      return {
        url: "https://player.vimeo.com/video/" + parts[1] + "?dnt=1" + (h ? "&h=" + h : ""),
        ratio: "16/9",
        provider: "Vimeo",
      };
    }
  } catch {
    return;
  }
  return undefined;
}
export function resolvedRatio(url: string, ratio?: string) {
  return ratios.some((r) => ratio === r) && ratio !== "auto"
    ? ratio!
    : embedVideo(url)?.ratio || "auto";
}
