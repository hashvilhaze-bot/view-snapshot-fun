import { createContext, useContext } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const roles = {
  admin: "מנהל אתר",
  site_editor: "עורך אתר",
  content_editor: "עורך תוכן",
} as const;
export const contentTypes = {
  trek: "טרקים",
  article: "מאמרים",
  experience: "חוויות",
  destination: "יעדים",
} as const;
export const permissionsSchema = z.object({
  role: z.enum(["admin", "site_editor", "content_editor"]),
  types: z.array(z.enum(["trek", "article", "experience", "destination"])),
  crm: z.boolean(),
});
export type Permissions = z.infer<typeof permissionsSchema>;
export const membersSchema = z.array(
  permissionsSchema.extend({
    email: z.string(),
    state: z.enum(["active", "invited", "disabled"]),
    expires: z.string().nullable(),
    version: z.number().int(),
  }),
);
export type Member = z.infer<typeof membersSchema>[number];
export const TeamContext = createContext<Permissions | null>(null);
export function usePermissions() {
  const value = useContext(TeamContext);
  if (!value) throw new Error("Missing team context");
  return value;
}
export async function teamRequest<T>(
  action: "users" | "accept" | "access" | "form-actions",
  schema: z.ZodType<T>,
  payload?: object,
) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw { code: "42501" };
  const res = await fetch("/api/admin/" + action, {
    method: payload ? "POST" : "GET",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + data.session.access_token,
      ...(payload ? { "Content-Type": "application/json" } : {}),
    },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  const parsed: unknown = await res.json();
  if (!res.ok) throw parsed;
  return schema.parse(parsed);
}
export function canOpen(path: string, access: Permissions) {
  switch (path.replace(/\/$/, "")) {
    case "/admin/guide":
    case "/admin":
      return true;
    case "/admin/content":
    case "/admin/media":
      return access.role !== "content_editor" || access.types.length > 0;
    case "/admin/treks":
      return access.role !== "content_editor" || access.types.includes("trek");
    case "/admin/trips":
      return access.role === "admin" && access.crm;
    case "/admin/leads":
    case "/admin/reports":
      return access.crm;
    case "/admin/form-actions":
    case "/admin/users":
    case "/admin/redirects":
    case "/admin/settings":
    case "/admin/history":
    case "/admin/integrations":
      return access.role === "admin";
    case "/admin/home":
    case "/admin/menus":
    case "/admin/seo":
    case "/admin/calendar":
    case "/admin/statistics":
    case "/design-guide":
      return access.role !== "content_editor";
    default:
      return false;
  }
}
export const inviteReply = z.object({
  token: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional(),
  expires: z.string().optional(),
});
