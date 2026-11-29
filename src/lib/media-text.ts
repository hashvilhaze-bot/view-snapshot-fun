import type { MediaExt } from "./media-formats";
export const isTextDocument = (ext: MediaExt) => ext === "gpx" || ext === "csv" || ext === "txt";
export const isGzip = (b: Uint8Array) => b[0] === 31 && b[1] === 139 && b[2] === 8;
const maxText = 16 * 1024 * 1024;
export async function validText(bytes: Uint8Array, ext: MediaExt) {
  if (bytes.byteLength > maxText) return false;
  let blob = new Blob([new Uint8Array(bytes)]);
  if (isGzip(bytes)) {
    const reader = blob.stream().pipeThrough(new DecompressionStream("gzip")).getReader(),
      parts: Uint8Array<ArrayBuffer>[] = [];
    let n = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > maxText) {
        await reader.cancel();
        return false;
      }
      parts.push(new Uint8Array(value));
    }
    blob = new Blob(parts);
  }
  try {
    const data = new Uint8Array(await blob.arrayBuffer());
    const encoding =
      data[0] === 255 && data[1] === 254
        ? "utf-16le"
        : data[0] === 254 && data[1] === 255
          ? "utf-16be"
          : "utf-8";
    const text = new TextDecoder(encoding, { fatal: true }).decode(data);
    if (
      !text.trim() ||
      Array.from(text.slice(0, 8192)).some((c) => c.charCodeAt(0) < 32 && !"\t\r\n".includes(c))
    )
      return false;
    return (
      ext !== "gpx" ||
      (/^\s*(?:<\?xml[^?]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<gpx(?:\s|>)/i.test(text) &&
        !/<!DOCTYPE/i.test(text))
    );
  } catch {
    return false;
  }
}
export async function compressText(file: File, ext: MediaExt) {
  const compressed = await new Response(
    file.stream().pipeThrough(new CompressionStream("gzip")),
  ).blob();
  return {
    blob: compressed.size < file.size ? new Blob([compressed], { type: "application/gzip" }) : file,
    ext,
  };
}
