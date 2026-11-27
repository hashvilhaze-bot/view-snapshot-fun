import { z } from "zod";
import { smallJson, teamRpc } from "./team-api.server";
import { operationsSchema, normalizeLayers, type Layers } from "./visual-rules";
import { supabase } from "@/integrations/supabase/client";
const write = z
  .object({
    id: z.string().uuid(),
    scope: z.string().max(90),
    revision: z.number().int().nonnegative(),
    action: z.enum(["draft", "publish", "restore"]),
    operations: operationsSchema,
    version: z.number().int().positive().optional(),
  })
  .strict();
export async function visualWrite(req: Request) {
  const fail = (status: number) =>
    Response.json(
      { code: "invalid_visual_request" },
      { status, headers: { "Cache-Control": "private, no-store" } },
    );
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return fail(401);
  if (req.method !== "POST" || req.headers.get("origin") !== new URL(req.url).origin)
    return fail(403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415);
  try {
    const body = await smallJson(req, 220000);
    if (new URL(req.url).pathname.endsWith("/visual-read")) {
      const parsed = z.object({ id: z.string().uuid() }).strict().safeParse(body);
      return parsed.success ? teamRpc(auth, "visual_read", { item_id: parsed.data.id }) : fail(400);
    }
    const result = write.safeParse(body);
    if (!result.success) return fail(400);
    const { id, scope, revision, action, operations, version } = result.data;
    return teamRpc(auth, "visual_write", {
      item_id: id,
      scope_key: scope,
      expected: revision,
      operation: action,
      operations,
      version_no: version ?? null,
    });
  } catch (e) {
    return fail(e instanceof RangeError ? 413 : 400);
  }
}
export async function publishedVisual(
  path: string,
): Promise<{ id: string; kind: string; source: string | null; layers: Layers } | null> {
  try {
    const { data, error } = await supabase
      .rpc("visual_public", { address: path })
      .abortSignal(AbortSignal.timeout(2200));
    if (error || !data || typeof data !== "object" || Array.isArray(data)) return null;
    if (typeof data["id"] !== "string" || typeof data["kind"] !== "string") return null;
    return {
      id: data["id"],
      kind: data["kind"],
      source: typeof data["source"] === "string" ? data["source"] : null,
      layers: normalizeLayers(data["layers"]),
    };
  } catch {
    return null;
  }
}
