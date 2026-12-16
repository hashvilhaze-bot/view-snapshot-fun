import { ratios } from "./video-source";
import { z } from "zod";
import { safeAddress } from "./safe-address";
export const mediaSizes = { small: "קטן", medium: "בינוני", full: "רוחב מלא" } as const;
export const mediaSize = z.enum(["small", "medium", "full"]);
const src = z
  .string()
  .max(1800)
  .refine((v) => !v || safeAddress(v, true));
const short = z.string().max(600);
export const editorialBlock = z.discriminatedUnion("type", [
  z.object({ type: z.literal("image"), src, alt: short, caption: short, size: mediaSize }),
  z.object({
    type: z.literal("video"),
    ratio: z.enum(ratios).optional(),
    src,
    title: short,
    transcript: z.string().max(15000),
    size: mediaSize,
  }),
  z.object({ type: z.literal("quote"), text: z.string().max(5000), credit: short }),
  z.object({
    type: z.literal("button"),
    label: short,
    href: z
      .string()
      .max(1800)
      .refine((v) => !v || safeAddress(v)),
  }),
]);
export type EditorialBlock = z.infer<typeof editorialBlock>;
export type BodyBlock = string | { heading: string } | EditorialBlock;
export const elementNames = {
  image: "תמונה",
  video: "סרטון",
  quote: "ציטוט",
  button: "כפתור",
} as const;
export function newBlock(type: EditorialBlock["type"]): EditorialBlock {
  switch (type) {
    case "image":
      return { type, src: "", alt: "", caption: "", size: "full" };
    case "video":
      return { type, src: "", title: "", transcript: "", size: "full" };
    case "quote":
      return { type, text: "", credit: "" };
    case "button":
      return { type, label: "", href: "" };
  }
}
