import { ratios } from "./video-source";
import { spanSchema } from "./inline-text";
import { safeAddress } from "./safe-address";
import { photoMeta } from "./photo-meta";
import { z } from "zod";
export const devices = ["desktop", "tablet", "mobile"] as const;
export const states = ["base", "hover", "before", "after"] as const;
export const designProps = {
  position: "שיטת מיקום",
  insetBlockStart: "מרחק מלמעלה",
  insetBlockEnd: "מרחק מלמטה",
  insetInlineStart: "מרחק מתחילת השורה",
  insetInlineEnd: "מרחק מסוף השורה",
  zIndex: "סדר שכבות",
  alignSelf: "יישור הרכיב",
  justifySelf: "יישור אופקי ברשת",
  order: "סדר בפריסה",
  marginInlineStart: "מרווח בתחילת השורה",
  marginInlineEnd: "מרווח בסוף השורה",
  color: "צבע טקסט",
  backgroundColor: "צבע רקע",
  fontFamily: "גופן",
  fontSize: "גודל גופן",
  fontWeight: "משקל",
  lineHeight: "גובה שורה",
  textAlign: "יישור טקסט",
  opacity: "שקיפות",
  padding: "ריווח פנימי",
  paddingBlockStart: "ריווח פנימי למעלה",
  paddingBlockEnd: "ריווח פנימי למטה",
  paddingInlineStart: "ריווח פנימי בתחילת השורה",
  paddingInlineEnd: "ריווח פנימי בסוף השורה",
  marginInline: "מרווח אופקי",
  rowGap: "רווח בין שורות",
  columnGap: "רווח בין עמודות",
  marginBlock: "מרווח אנכי",
  gap: "מרווח בין פריטים",
  width: "רוחב",
  maxWidth: "רוחב מרבי",
  minHeight: "גובה מזערי",
  display: "תצוגה",
  flexDirection: "כיוון פריסה",
  alignItems: "יישור פריטים",
  justifyContent: "פיזור פריטים",
  gridTemplateColumns: "עמודות ברשת",
  borderWidth: "עובי מסגרת",
  borderStyle: "סוג מסגרת",
  borderColor: "צבע מסגרת",
  borderRadius: "עיגול פינות",
  boxShadow: "צל",
  objectFit: "התאמת תמונה",
  objectPosition: "מיקום תמונה",
} as const;
export type Prop = keyof typeof designProps;
export const choices: Partial<Record<Prop, string[]>> = {
  position: ["static", "relative", "absolute", "sticky"],
  alignSelf: ["auto", "start", "center", "end", "stretch"],
  justifySelf: ["auto", "start", "center", "end", "stretch"],
  fontFamily: ['"Pompei Block FS"', "inherit", "system-ui"],
  fontWeight: ["300", "400", "600", "900"],
  textAlign: ["start", "center", "end"],
  display: ["block", "flex", "grid", "none"],
  flexDirection: ["row", "column", "row-reverse"],
  alignItems: ["start", "center", "end", "stretch"],
  justifyContent: ["start", "center", "end", "space-between"],
  gridTemplateColumns: ["1fr", "1fr 1fr", "1fr 1fr 1fr", "1fr 1fr 1fr 1fr"],
  borderStyle: ["none", "solid", "dashed", "dotted"],
  boxShadow: ["none", "0 4px 16px #18334722", "0 8px 32px #18334733"],
  objectFit: ["cover", "contain"],
  objectPosition: ["center", "top", "bottom", "left", "right"],
};
export const palette = ["#1c3446", "#a64d19", "#f8f7f2", "#eaf0f2", "#ffffff", "#526577"];
export function validStyle(prop: Prop, value: string) {
  if ((prop === "zIndex" || prop === "order") && value !== "") return /^-?\d{1,3}$/.test(value);
  if (value === "") return true;
  if (prop === "marginInline" && ["auto", "0 auto", "auto 0"].includes(value)) return true;
  if (choices[prop]) return choices[prop]!.includes(value);
  if (["color", "backgroundColor", "borderColor"].includes(prop))
    return /^#[\da-f]{6}$/i.test(value);
  if (prop === "opacity") return /^(0(?:\.\d{1,3})?|1(?:\.0+)?)$/.test(value);
  if (prop === "lineHeight" && /^\d(?:\.\d{1,3})?$/.test(value)) return Number(value) > 0;
  return (
    value === "0" ||
    (/^-?\d{1,4}(?:\.\d{1,3})?(vw|vh|rem|em|px|%)$/.test(value) &&
      (prop.startsWith("margin") || prop.startsWith("inset") || !value.startsWith("-")))
  );
}
export { safeAddress } from "./safe-address";
const url = z
  .string()
  .max(1800)
  .refine((v) => safeAddress(v));
const media = z
  .string()
  .max(1800)
  .refine((v) => safeAddress(v, true));
export { spanSchema, type RichSpan } from "./inline-text";
export const slideSchema = z
  .object({
    title: z.string().max(200).optional(),
    description: z.string().max(1200).optional(),
    src: media,
    alt: z.string().max(450),
    name: z.string().trim().min(1).max(140),
    position: z.enum(["village", "lake", "mountain", "center", "left", "right", "top", "bottom"]),
  })
  .strict();
export type VisualSlide = z.infer<typeof slideSchema>;
export const blockKinds = [
  "paragraph",
  "heading",
  "link",
  "image",
  "video",
  "list",
  "container",
  "section",
  "videoSection",
  "photoSection",
  "gallerySection",
  "splitSection",
  "actionSection",
  "faq",
  "question",
  "card",
  "gallery",
  "menuGroup",
  "menuLink",
] as const;
const target = z.string().regex(/^[A-Za-z0-9_-]{1,96}$/),
  seed = z.string().uuid();
const style = z
  .object({
    device: z.enum(devices),
    state: z.enum(states),
    prop: z.enum(Object.keys(designProps) as [Prop, ...Prop[]]),
    value: z.string().max(80),
  })
  .strict()
  .refine((v) => validStyle(v.prop, v.value));
const patch = z.discriminatedUnion("field", [
  z.object({ field: z.literal("name"), value: z.string().max(80) }).strict(),
  z.object({ field: z.literal("rich"), value: z.array(spanSchema).max(160) }).strict(),
  z.object({ field: z.literal("href"), value: url }).strict(),
  z.object({ field: z.literal("blank"), value: z.boolean() }).strict(),
  z.object({ field: z.literal("src"), value: media }).strict(),
  z.object({ field: z.literal("image"), value: photoMeta.extend({ src: media }) }).strict(),
  z.object({ field: z.literal("placeholder"), value: z.string().max(240) }).strict(),
  z.object({ field: z.literal("labelText"), value: z.string().max(500) }).strict(),
  z.object({ field: z.literal("ratio"), value: z.enum(ratios) }).strict(),
  z.object({ field: z.literal("poster"), value: media }).strict(),
  z.object({ field: z.literal("alt"), value: z.string().max(400) }).strict(),
  z.object({ field: z.literal("slides"), value: z.array(slideSchema).min(1).max(8) }).strict(),
  z
    .object({
      field: z.literal("part"),
      value: z
        .object({
          part: z.enum(["header", "footer", "mobile"]),
          variant: z.enum(["inherit", "compact", "hidden"]),
        })
        .strict(),
    })
    .strict(),
  z.object({ field: z.literal("style"), value: style }).strict(),
]);
export type VisualPatch = z.infer<typeof patch>;
export const opSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("edit"), target, patch }).strict(),
  z
    .object({
      op: z.literal("insert"),
      target,
      seed,
      kind: z.enum(blockKinds),
      source: target.optional(),
      snapshot: seed.optional(),
      place: z.enum(["inside", "after", "before"]),
    })
    .strict(),
  z.object({ op: z.literal("copy"), target, seed, detached: z.literal(true).optional() }).strict(),
  z
    .object({
      op: z.literal("move"),
      target,
      by: z.enum(["up", "down", "before", "after", "inside"]),
      to: target.optional(),
    })
    .strict(),
  z.object({ op: z.literal("remove"), target }).strict(),
]);
export const operationsSchema = z.array(opSchema).max(500);
export type VisualOp = z.infer<typeof opSchema>;
export type Layers = Record<string, VisualOp[]>;
export interface LayerRecord {
  revision: number;
  live: number | null;
  draft: VisualOp[];
  published: VisualOp[];
  history: { revision: number; at: string; action: string }[];
}
export function compactEdit(ops: VisualOp[], op: VisualOp): VisualOp[] {
  if (op.op !== "edit") return [...ops, op];
  const same = (a: VisualPatch, b: VisualPatch) =>
    a.field === b.field &&
    (a.field !== "part" || (b.field === "part" && a.value.part === b.value.part)) &&
    (a.field !== "style" ||
      (b.field === "style" &&
        a.value.device === b.value.device &&
        a.value.state === b.value.state &&
        a.value.prop === b.value.prop));
  // A subsequent duplicate must retain the value that existed when it was made.
  const boundary = ops.reduce((last, v, i) => (v.op !== "edit" ? i : last), -1);
  return [
    ...ops.filter(
      (v, i) =>
        i <= boundary || v.op !== "edit" || v.target !== op.target || !same(v.patch, op.patch),
    ),
    op,
  ];
}
export function normalizeLayers(raw: unknown): Layers {
  if (!raw || typeof raw !== "object") return {};
  const result: Layers = {};
  for (const [key, value] of Object.entries(raw)) {
    const parsed = operationsSchema.safeParse(value);
    if (parsed.success && parsed.data.length) result[key] = parsed.data;
  }
  return result;
}
