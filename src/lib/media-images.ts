import { ascii, mediaTypes, type MediaExt } from "./media-formats";
import type { PreparedFile } from "./media-optimize";
function hasFrames(b: Uint8Array, ext: MediaExt) {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (ext === "gif") return true;
  if (ext === "avif") return ascii(b, 0, Math.min(128, b.length)).includes("avis");
  if (ext === "webp") return ascii(b, 12, 4) === "VP8X" && !!(b[20]! & 2);
  if (ext === "png") {
    for (let i = 8; i + 12 <= b.length;) {
      const kind = ascii(b, i + 4, 4);
      if (kind === "acTL") return true;
      if (kind === "IDAT") break;
      i += 12 + view.getUint32(i);
    }
  }
  return false;
}
export async function optimizeImage(
  file: File,
  bytes: Uint8Array,
  ext: MediaExt | "svg",
  share: boolean,
  signal: AbortSignal,
): Promise<PreparedFile> {
  const img = new Image(),
    url = URL.createObjectURL(
      new Blob([file], { type: ext === "svg" ? "image/svg+xml" : mediaTypes[ext] }),
    );
  try {
    img.src = url;
    await img.decode();
    if (
      !img.naturalWidth ||
      !img.naturalHeight ||
      img.naturalWidth * img.naturalHeight > 80_000_000
    )
      throw Error("מידות התמונה גדולות מדי לעיבוד.");
    const max = share ? 1200 : 2400;
    if (!share && ext !== "svg" && hasFrames(bytes, ext)) {
      const { compressAnimation } = await import("./media-animation");
      const compact = await compressAnimation(file, max, signal).catch(() => null);
      signal.throwIfAborted();
      return compact && compact.size < file.size
        ? { blob: compact, ext: "webp" }
        : { blob: file, ext, note: "פורמט ההנפשה נשמר." };
    }
    const ratio = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("הדפדפן לא הצליח לעבד את התמונה.");
    if (share) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const target = share ? "jpg" : "webp";
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (v) => (v ? resolve(v) : reject(Error("המרת התמונה נכשלה."))),
        mediaTypes[target],
        0.83,
      ),
    );
    if (ext !== "svg" && (!share || ext === "jpg" || ext === "png") && blob.size >= file.size)
      return { blob: file, ext };
    return { blob, ext: blob.type === "image/png" ? ("png" as const) : target };
  } finally {
    URL.revokeObjectURL(url);
  }
}
