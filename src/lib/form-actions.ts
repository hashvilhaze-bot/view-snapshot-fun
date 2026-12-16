import { z } from "zod";

export const formScopes = {
  home: "הטופס בדף הבית",
  contact: "טופס צור קשר",
  quote: "בקשת הצעה",
  page: "טפסים בעמודי תוכן",
};
export function submittedFormScope(kind: string, page?: string, source?: string) {
  if (kind === "manual") return "manual";
  if (kind === "quote") return "quote";
  if (kind !== "contact") return "unknown";
  const path = page === "/" ? page : page?.replace(/\/+$/, "");
  if (path === "/") return "home";
  if (path === "/contact" || (!path && source === "contact-page")) return "contact";
  return path ? "page" : "unknown-contact";
}
export function submittedFormName(kind: string, page?: string, source?: string) {
  return formScopeName(submittedFormScope(kind, page, source));
}
export function formScopeName(scope: string) {
  if (scope === "manual") return "פנייה ידנית";
  if (scope === "unknown-contact") return "טופס פנייה ללא עמוד מזוהה";
  return Object.hasOwn(formScopes, scope)
    ? formScopes[scope as keyof typeof formScopes]
    : "טופס לא מזוהה";
}

export const mailFields = {
  name: "שם",
  phone: "טלפון",
  email: "מייל",
  note: "הודעה ופרטים נוספים",
  dates: "מועד הטיול",
  travelers: "מספר מטיילים",
  selected: "מסלולים שנבחרו",
  considered: "מסלולים שנשקלו",
  quizAnswers: "תשובות לשאלון",
  interests: "תחומי עניין",
  contextSource: "מקור הבחירה",
  form_page: "עמוד הטופס",
  origin_page: "עמוד ההגעה",
  channel: "ערוץ הגעה",
  privacyAccepted: "אישור מדיניות פרטיות",
};
export const scopeSchema = z.enum(["home", "contact", "quote", "page"]);
export const fieldKeys = Object.keys(mailFields) as [
  keyof typeof mailFields,
  ...(keyof typeof mailFields)[],
];
export const ruleSchema = z.object({
  destination: z
    .string()
    .max(240)
    .regex(/^(?:|\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?)$/),
  notify: z.boolean(),
  recipients: z.array(z.email().max(254)).min(1).max(10),
  sender_name: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[^<>"\r\n]+$/),
  subject: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .regex(/^[^\r\n]+$/),
  intro: z.string().max(1500),
  reply_to: z.union([z.literal(""), z.email().max(254)]),
  fields: z.array(z.enum(fieldKeys)).min(1).max(fieldKeys.length),
});
export const connectionSchema = z.object({
  sender: z.email().max(254),
  key: z
    .string()
    .max(250)
    .regex(/^re_[A-Za-z0-9_-]{5,}$/)
    .optional(),
});
export const formActionsState = z.object({
  forms: z.array(ruleSchema.extend({ scope: scopeSchema, version: z.number().int() })),
  connection: z.object({ sender: z.string(), hasKey: z.boolean(), version: z.number().int() }),
  delivery: z.record(
    z.string(),
    z.object({ waiting: z.number(), accepted: z.number(), failed: z.number() }),
  ),
});
export type FormActionsState = z.infer<typeof formActionsState>;
export type SavedRule = FormActionsState["forms"][number];
