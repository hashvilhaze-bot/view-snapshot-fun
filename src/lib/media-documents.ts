import { mediaTypes, type MediaExt } from "./media-formats";
export async function optimizeDocument(file: File, data: Uint8Array, ext: MediaExt) {
  let out: Uint8Array | undefined;
  if (ext === "pdf") {
    const { PDFDocument, PDFDict, PDFName } = await import("pdf-lib");
    const doc = await PDFDocument.load(data, { ignoreEncryption: true, updateMetadata: false });
    const signed = doc.context
      .enumerateIndirectObjects()
      .some(([, v]) => v instanceof PDFDict && v.has(PDFName.of("ByteRange")));
    if (doc.isEncrypted || signed)
      return { blob: file, ext, note: "הקובץ המקורי נשמר כדי לשמור על ההצפנה או החתימה." };
    out = await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false,
    });
  } else if (ext === "docx" || ext === "xlsx" || ext === "pptx") {
    const { readOffice } = await import("./media-office");
    out = readOffice(data, ext, true) ?? undefined;
  }
  if (!out) throw Error("לא ניתן לקרוא את המסמך.");
  return {
    blob:
      out.byteLength < file.size
        ? new Blob([new Uint8Array(out)], { type: mediaTypes[ext] })
        : file,
    ext,
  };
}
