import { z } from "zod";
import { smallJson, teamRpc } from "./team-api.server";
import { photoMeta } from "./media-catalog";
const path = z
  .string()
  .max(350)
  .regex(
    /^\/(?:brand\/hashvil-(?:logo(?:-light)?|symbol)\.svg|media\/files\/[a-f0-9]{64}\.[a-z0-9]{3,4}|media\/site\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.jpg|__l5e\/assets-v1\/[a-f0-9-]{36}\/[\w.-]+|(?:journal|nav)\/[\w-]+\.webp|favicon\.png)$/,
  );
const request = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("list"),
    args: z.object({
      trash: z.boolean().optional(),
      search: z.string().max(150).optional(),
      use: z.enum(["file", "image", "video"]).optional(),
      offset: z.number().int().min(0).max(100000).optional(),
    }),
  }),
  z.object({
    action: z.enum(["trash", "restore"]),
    args: z.object({ path, revision: z.number().int().positive() }),
  }),
  z.object({ action: z.literal("get"), args: z.object({ path }) }),
  z.object({
    action: z.literal("update"),
    args: z.object({ path, revision: z.number().int().positive(), meta: photoMeta }),
  }),
]);
export async function mediaCatalog(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return new Response(null, { status: 401 });
  if (req.method !== "POST" || req.headers.get("origin") !== new URL(req.url).origin)
    return new Response(null, { status: 403 });
  try {
    const body = request.parse(await smallJson(req, 18000));
    return teamRpc(auth, "editor_media", body);
  } catch {
    return new Response(null, { status: 400 });
  }
}
