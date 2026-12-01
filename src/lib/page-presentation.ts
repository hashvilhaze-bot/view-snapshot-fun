import { inlineText } from "./inline-text";
import { mediaSize } from "./editorial-blocks";
import { z } from "zod";
import { safeAddress } from "./safe-address";
import { photoMeta } from "./photo-meta";
export const pictureSchema = photoMeta.extend({
  size: mediaSize.optional(),
  captionRich: inlineText.optional(),
  id: z.string().max(96),
  src: z
    .string()
    .max(1800)
    .refine((v) => !v || safeAddress(v, true)),
});
export type Picture = z.infer<typeof pictureSchema>;
export const questionSchema = z.object({
  id: z.string().max(96),
  question: z.string().max(400),
  answer: z.string().max(4500),
  answerRich: inlineText.optional(),
});
export type Question = z.infer<typeof questionSchema>;
export const formField = z.object({
  key: z.string().regex(/^[\w-]{1,75}$/),
  label: z.string().max(160),
  placeholder: z.string().max(240).default(""),
  required: z.boolean().default(false),
  type: z.enum(["text", "tel", "email", "textarea", "select"]),
  options: z.array(z.string().max(160)).max(40).default([]),
});
export const formSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(180),
  submit: z.string().max(120),
  success: z.string().max(450),
  fields: z.array(formField).max(24),
});
export type FormSettings = z.infer<typeof formSchema>;
export function normalizeForm(config: FormSettings): FormSettings {
  const email = formField.parse({
    key: "email",
    label: "מייל (חובה)",
    type: "email",
    required: true,
  });
  const fields = config.fields.filter((f) => f.key !== "email");
  const previous = config.fields.findIndex((f) => f.key === "email");
  fields.splice(previous < 0 ? Math.min(2, fields.length) : previous, 0, {
    ...email,
    placeholder: config.fields[previous]?.placeholder || "",
  });
  return { ...config, fields };
}
export function defaultForm(enabled = false, home = false): FormSettings {
  return {
    enabled,
    title: home ? "בואו נדבר על הטיול שלכם" : "שליחת פנייה",
    submit: home ? "אני רוצה לתכנן טיול עם אוהד" : "שליחת הפנייה",
    success: "הפנייה נשלחה לאוהד. תודה שכתבתם.",
    fields: [
      ["name", "שם", "text"],
      ["phone", "טלפון לחזרה", "tel"],
      ["email", "מייל (חובה)", "email"],
      ["note", "מה תרצו לשאול?", "textarea"],
    ].map(([key, label, type]) => formField.parse({ key, label, type, required: true })),
  };
}
export const presentationSchema = z.object({
  related: z
    .array(
      z
        .string()
        .max(240)
        .regex(/^\/(?!\/)[a-z0-9/-]*$/),
    )
    .max(40)
    .optional(),
  cover: pictureSchema.nullable().optional(),
  gallery: z.array(pictureSchema).max(80).optional(),
  faq: z.array(questionSchema).max(65).optional(),
  form: formSchema.optional(),
  interfaceText: z.record(z.string().max(160), z.string().max(900)).optional(),
});
export type Presentation = z.infer<typeof presentationSchema>;
export type Inventory = { cover: Picture | null; gallery: Picture[]; faq: Question[] };
