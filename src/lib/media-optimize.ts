import {
  allowed,
  extension,
  matchesFile,
  mediaTypes,
  originalsLimit,
  uploadLimit,
  type MediaExt,
  type MediaUse,
} from "./media-formats";
export type PreparedFile = { blob: Blob; ext: MediaExt; note?: string };
export async function prepareFile(
  file: File,
  use: MediaUse,
  share: boolean,
  signal: AbortSignal,
  status: (text: string) => void,
): Promise<PreparedFile> {
  if (!file.size || file.size > originalsLimit) throw Error("אפשר לבחור קובץ עד 50 MB.");
  const svg = /\.svg$/i.test(file.name),
    ext = extension(file.name);
  if (svg ? use === "video" : !ext || !allowed(ext, use))
    throw Error("סוג הקובץ אינו מתאים לשדה הזה.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (!svg && (!ext || !(await matchesFile(data, ext))))
    throw Error("תוכן הקובץ אינו תואם לפורמט שלו.");
  signal.throwIfAborted();
  let result: PreparedFile;
  if (svg || (ext && mediaTypes[ext].startsWith("image/"))) {
    const { optimizeImage } = await import("./media-images");
    result = await optimizeImage(file, data, svg ? "svg" : ext!, share, signal);
  } else if (ext === "webm" || ext === "mp4" || ext === "mov") {
    const { optimizeVideo } = await import("./media-video");
    result = await optimizeVideo(file, ext, signal, status);
  } else if (ext === "txt" || ext === "csv" || ext === "gpx") {
    const { compressText } = await import("./media-text");
    result = await compressText(file, ext);
  } else {
    const { optimizeDocument } = await import("./media-documents");
    result = await optimizeDocument(file, data, ext!);
  }
  if (result.blob.size > uploadLimit)
    throw Error("גם אחרי העיבוד הקובץ גדול מ־24 MB. אפשר לבחור גרסה קטנה יותר.");
  if (!result.blob.size) throw Error("עיבוד הקובץ לא הושלם.");
  return result;
}
