import {
  Input,
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Output,
  Conversion,
  Mp4OutputFormat,
  WebMOutputFormat,
  QUALITY_MEDIUM,
} from "mediabunny";
import type { MediaExt } from "./media-formats";
export async function optimizeVideo(
  file: File,
  ext: MediaExt,
  signal: AbortSignal,
  status: (v: string) => void,
) {
  const target = ext === "webm" ? "webm" : "mp4";
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw Error("בקובץ לא נמצא ערוץ וידאו.");
    const width = await track.getDisplayWidth(),
      height = await track.getDisplayHeight();
    const transparent = await track.canBeTransparent();
    if (transparent && target !== "webm" && ext === "mp4")
      return { blob: file, ext, note: "המקור נשמר כדי לשמור על השקיפות." };
    const scale = Math.min(1, 1920 / Math.max(width, height));
    const output = new Output({
      target: new BufferTarget(),
      format:
        target === "webm"
          ? new WebMOutputFormat()
          : new Mp4OutputFormat({ fastStart: "in-memory" }),
    });
    const conversion = await Conversion.init({
      input,
      output,
      showWarnings: false,
      video: {
        width: Math.max(2, 2 * Math.round((width * scale) / 2)),
        height: Math.max(2, 2 * Math.round((height * scale) / 2)),
        fit: "contain",
        bitrate: QUALITY_MEDIUM,
        alpha: transparent ? "keep" : "discard",
        codec: target === "webm" ? "vp9" : "avc",
      },
      tracks: "all",
    });
    if (!conversion.isValid || conversion.discardedTracks.length) {
      if (ext === "mov")
        throw Error("הדפדפן אינו יכול להמיר את הסרטון. אפשר להעלות גרסת MP4 או WebM.");
      return { blob: file, ext, note: "פורמט הווידאו המקורי מתאים לאתר ונשמר." };
    }
    signal.throwIfAborted();
    const cancel = () => {
      void conversion.cancel().catch(() => {});
    };
    signal.addEventListener("abort", cancel, { once: true });
    conversion.onProgress = (p) => status("מעבד את הסרטון · " + Math.round(p * 100) + "%");
    try {
      await conversion.execute();
    } finally {
      signal.removeEventListener("abort", cancel);
    }
    const blob = new Blob([output.target.buffer!], {
      type: target === "mp4" ? "video/mp4" : "video/webm",
    });
    return ext === target && file.size <= blob.size
      ? { blob: file, ext }
      : { blob, ext: target as "mp4" | "webm" };
  } finally {
    input.dispose();
  }
}
