import { unzipSync, zipSync } from "fflate";
type OfficeType = "docx" | "xlsx" | "pptx";
const entries = {
  docx: ["word/document.xml", "wordprocessingml.document"],
  xlsx: ["xl/workbook.xml", "spreadsheetml.sheet"],
  pptx: ["ppt/presentation.xml", "presentationml.presentation"],
} as const;
export function readOffice(bytes: Uint8Array, ext: OfficeType, optimize: boolean) {
  let total = 0,
    count = 0,
    main = false,
    signed = false;
  const files = unzipSync(bytes, {
    filter(entry) {
      total += entry.originalSize;
      if (
        ++count > 4000 ||
        total > 80 * 1024 * 1024 ||
        entry.originalSize > 40 * 1024 * 1024 ||
        (entry.name === "[Content_Types].xml" && entry.originalSize > 1024 * 1024)
      )
        throw Error("המסמך גדול מדי לעיבוד.");
      if (entry.name === entries[ext][0]) main = true;
      if (entry.name.toLowerCase().endsWith("vbaproject.bin"))
        throw Error("אפשר להעלות מסמכי Office ללא פקודות מאקרו.");
      if (entry.name.startsWith("_xmlsignatures/")) signed = true;
      return optimize || entry.name === "[Content_Types].xml";
    },
  });
  const content = new TextDecoder().decode(files["[Content_Types].xml"] ?? new Uint8Array());
  if (!main || !content.includes(entries[ext][1] + ".main+xml") || /macroEnabled/i.test(content))
    return null;
  return optimize && !signed ? zipSync(files, { level: 9 }) : bytes;
}
