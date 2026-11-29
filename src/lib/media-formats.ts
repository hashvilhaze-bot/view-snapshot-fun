export const mediaTypes = {
  gpx: "application/gpx+xml",
  txt: "text/plain",
  csv: "text/csv",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
} as const;
export type MediaExt = keyof typeof mediaTypes;
export type MediaUse = "image" | "video" | "file";
export const originalsLimit = 50 * 1024 * 1024;
export const uploadLimit = 24 * 1024 * 1024;
export const mediaPrefix = "/media/files/";
export function allowed(ext: MediaExt, use: MediaUse) {
  return use === "file" || mediaTypes[ext].startsWith(use + "/");
}
export function extension(name: string) {
  const raw = name.split(".").pop()?.toLowerCase();
  const ext = raw === "jpeg" ? "jpg" : raw === "apng" ? "png" : raw;
  return ext && Object.hasOwn(mediaTypes, ext) ? (ext as MediaExt) : null;
}
export function accepts(use: MediaUse) {
  return [
    ...Object.keys(mediaTypes)
      .filter((x) => allowed(x as MediaExt, use))
      .map((x) => "." + x),
    ...(use !== "video" ? [".jpeg", ".apng", ".svg"] : []),
  ].join(",");
}
export function ascii(bytes: Uint8Array, start: number, length: number) {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}
export async function matchesFile(bytes: Uint8Array, ext: MediaExt) {
  if (ext === "txt" || ext === "csv" || ext === "gpx") {
    const { validText } = await import("./media-text");
    return validText(bytes, ext);
  }
  if (bytes.length < 12) return false;
  const tag = ascii(bytes, 0, 4);
  switch (ext) {
    case "jpg":
      return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case "png":
      return ascii(bytes, 0, 8) === "\x89PNG\r\n\x1a\n";
    case "gif":
      return ["GIF87a", "GIF89a"].includes(ascii(bytes, 0, 6));
    case "webp":
      return tag === "RIFF" && ascii(bytes, 8, 4) === "WEBP";
    case "avif":
    case "mov":
    case "mp4": {
      if (ascii(bytes, 4, 4) !== "ftyp") return false;
      const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
      const brands = [ascii(bytes, 8, 4)];
      for (let i = 16; i + 4 <= Math.min(size, bytes.length, 256); i += 4)
        brands.push(ascii(bytes, i, 4));
      if (ext === "avif") return brands.some((b) => b === "avif" || b === "avis");
      if (brands.some((b) => ["avif", "avis", "mif1", "heic", "heix"].includes(b))) return false;
      return ext === "mov"
        ? brands.includes("qt  ") || brands.some((b) => b.startsWith("iso"))
        : brands.some(
            (b) =>
              ["isom", "avc1", "mp41", "mp42", "M4V ", "dash", "MSNV"].includes(b) ||
              /^iso[2-9]$/.test(b),
          );
    }
    case "webm":
      return (
        tag === "\x1a\x45\xdf\xa3" && ascii(bytes, 0, Math.min(256, bytes.length)).includes("webm")
      );
    case "pdf":
      return (
        ascii(bytes, 0, 5) === "%PDF-" &&
        ascii(bytes, Math.max(0, bytes.length - 2048), 2048).includes("%%EOF")
      );
    default: {
      if (tag !== "PK\x03\x04") return false;
      const { readOffice } = await import("./media-office");
      return !!readOffice(bytes, ext, false);
    }
  }
}
export function formatBytes(size: number) {
  return size < 1024 * 1024
    ? new Intl.NumberFormat("he-IL", { maximumFractionDigits: 1 }).format(size / 1024) + " KB"
    : new Intl.NumberFormat("he-IL", { maximumFractionDigits: 1 }).format(size / 1024 / 1024) +
        " MB";
}
