import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { z } from "zod";
import { controlsSchema, controlSections } from "./site-controls";

export const statuses = {
  new: "חדש",
  working: "בטיפול",
  offered: "הוצעה הצעה",
  won: "נסגר",
  irrelevant: "לא רלוונטי",
};
export type Status = keyof typeof statuses;
export const formNames: Record<string, string> = {
  contact: "טפסי פנייה",
  quote: "בקשת הצעה",
  manual: "פנייה ידנית",
};
export const statusSchema = z.enum(["new", "working", "offered", "won", "irrelevant"]);
const noteSchema = z.object({ actor: z.string(), body: z.string(), created_at: z.string() });
const attributionSchema = z.object({
  form_page: z.string(),
  landing_page: z.string(),
  campaign: z.record(z.string(), z.string()),
});
const leadSchema = z.object({
  id: z.string(),
  created_at: z.string(),
  form: z.string(),
  origin_page: z.string(),
  channel: z.string(),
  attribution: attributionSchema.nullish(),
  archived_at: z.string().nullish(),
  payload: z.record(z.string(), z.string()),
  status: statusSchema,
  assignee: z.string().nullable(),
  follow_up: z.string().nullable(),
  version: z.number(),
  delivery: z.string(),
  notes: z.array(noteSchema),
});
export const leadsSchema = z.object({
  rows: z.array(leadSchema),
  staff: z.array(z.string()),
  channels: z.array(z.string()),
  origins: z.array(z.string()),
});
export type Lead = z.infer<typeof leadSchema>;
export const exportSchema = leadSchema.omit({ notes: true, version: true, delivery: true }).array();
export const reportsSchema = z.array(
  z.object({
    form: z.string(),
    origin_page: z.string(),
    form_page: z.string(),
    campaign: z.string(),
    channel: z.string(),
    leads: z.number(),
    won: z.number(),
  }),
);
export const historySchema = z.array(
  z.object({
    actor: z.string(),
    action: z.string(),
    item: z.string().optional(),
    kind: z.string().optional(),
    revision: z.number().optional(),
    previous_title: z.string().optional(),
    target: z.string(),
    detail: z.string(),
    created_at: z.string(),
  }),
);
export const calendarSchema = z.object({
  articles: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      path: z.string(),
      paths: z.array(z.string()),
      date_key: z.string(),
      manual_date: z.string().nullable(),
      published_on: z.string().nullable(),
      leads: z.number(),
    }),
  ),
});
export const seoSchema = z.object({
  canonical: z.string().optional(),
  focus: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  image: z.string().optional(),
  noindex: z.boolean().optional(),
});
export type Seo = z.infer<typeof seoSchema>;
export const integrationsSchema = z.object({
  ga: z.string().optional(),
  pixel: z.string().optional(),
  verification: z.string().optional(),
  turnstile: z.string().optional(),
  googleClient: z.string().optional(),
  property: z.string().optional(),
  searchProperty: z.string().optional(),
});
export type Integrations = z.infer<typeof integrationsSchema>;
export const settingsSchema = z.object({
  config: integrationsSchema,
  version: z.number(),
  captchaSecret: z.boolean(),
});
export const pageSettingsSchema = z.object({ config: seoSchema, version: z.number() });
export const publicSchema = z.object({
  recentContent: z
    .array(z.object({ kind: z.enum(["article", "trek"]), path: z.string(), title: z.string() }))
    .optional(),
  controls: controlsSchema.optional(),
  library: z
    .record(
      z.string(),
      z.object({
        state: z.enum(["hidden", "redirect", "published"]),
        to: z.string().optional(),
        revision: z.number().optional(),
        source: z.string().nullable().optional(),
        category: z.string().nullish(),
        answer: z.string().nullish(),
        title: z.string().optional(),
        summary: z.string().optional(),
        kind: z.string().optional(),
        card: z
          .object({
            walks: z.number().optional(),
            altitude: z.string().optional(),
            character: z.string().optional(),
            difficulty: z.string().optional(),
            fit: z.string().optional(),
            notFor: z.string().optional(),
            kicker: z.string().optional(),
            teaser: z.string().optional(),
            combine: z.string().optional(),
          })
          .optional(),
      }),
    )
    .optional(),
  pages: z.record(z.string(), seoSchema),
  integrations: integrationsSchema,
});
export type PublicConfig = z.infer<typeof publicSchema>;
export async function fetchPublicConfig(): Promise<PublicConfig> {
  try {
    const { data, error } = await supabase
      .rpc("cms_public_config")
      .abortSignal(AbortSignal.timeout(2200));
    if (!error) return publicSchema.parse(data);
  } catch {
    /* Public content retains its original metadata during a database outage. */
  }
  return { pages: {}, integrations: {} };
}
export async function readCms<T>(
  section: string,
  schema: z.ZodType<T>,
  opts: Record<string, Json> = {},
) {
  return schema.parse(await operation("read", section, { section, opts }));
}
export async function editCms(
  action_name: string,
  target_key: string,
  expected: number,
  value: Record<string, Json | undefined>,
) {
  await operation("write", action_name, { action_name, target_key, expected, value });
}
async function operation(action: "read" | "write", key: string, args: unknown) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw Object.assign(new Error("Sign in required"), { code: "42501" });
  const module = controlSections.some((section) => section === key)
    ? "site-controls"
    : "operations";
  const res = await fetch("/api/admin/" + module + "-" + action, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + data.session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  const result: unknown = await res.json();
  if (!res.ok) throw result;
  return result;
}
export function friendlyError(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
  if (code === "40001") return "מנהל נוסף שמר שינוי. רעננו את הנתונים לפני השמירה הבאה.";
  if (code === "42501") return "לחשבון הזה אין הרשאה לפעולה.";
  return "הפעולה לא הושלמה. בדקו את הפרטים ונסו שוב.";
}
export function dateLabel(iso: string) {
  return new Intl.DateTimeFormat("he-IL", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "Asia/Jerusalem",
  }).format(new Date(iso));
}

export const staffSchema = z.array(z.string());
export const overviewSchema = z.object({ leads: z.number(), won: z.number(), due: z.number() });
