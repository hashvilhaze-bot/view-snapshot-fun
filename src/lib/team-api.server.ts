import { z } from "zod";

const change = z
  .object({
    operation: z.enum(["invite", "renew", "update", "disable"]),
    member_email: z.string().trim().email().max(254),
    expected: z.number().int().nonnegative(),
    permissions: z
      .object({
        role: z.enum(["admin", "site_editor", "content_editor"]),
        types: z.array(z.enum(["trek", "article", "experience", "destination"])).max(4),
        crm: z.boolean(),
      })
      .optional(),
  })
  .strict();
const accept = z.object({ invite_token: z.string().regex(/^[a-f0-9]{64}$/) }).strict();
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};
const failure = (status: number, code: string) => Response.json({ code }, { status, headers });

export async function smallJson(request: Request, limit = 4096) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      throw new RangeError();
    }
    chunks.push(value);
  }
  const data = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(data));
}

export async function teamApi(request: Request, action: string) {
  const read = request.method === "GET";
  const auth = request.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return failure(401, "42501");
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return failure(403, "42501");
  let rpc: string, args: unknown;
  if (read && action === "access") {
    rpc = "cms_access";
    args = {};
  } else if (read && action === "users") {
    rpc = "cms_read";
    args = { section: "users", opts: {} };
  } else if (request.method === "POST" && (action === "users" || action === "accept")) {
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return failure(415, "22023");
    try {
      const parsed = (action === "users" ? change : accept).safeParse(await smallJson(request));
      if (!parsed.success) return failure(400, "22023");
      args = parsed.data;
    } catch (e) {
      return failure(e instanceof RangeError ? 413 : 400, "22023");
    }
    rpc = action === "users" ? "cms_team_change" : "cms_team_accept";
  } else if (
    request.method === "POST" &&
    (action === "operations-read" || action === "operations-write")
  ) {
    if (origin !== new URL(request.url).origin) return failure(403, "42501");
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return failure(415, "22023");
    try {
      args = await smallJson(request, 20000);
    } catch (e) {
      return failure(e instanceof RangeError ? 413 : 400, "22023");
    }
    rpc = action === "operations-read" ? "cms_read" : "cms_edit";
  } else return failure(404, "unknown_action");
  return teamRpc(auth, rpc, args, action === "accept");
}
export async function teamRpc(auth: string | null, rpc: string, args: unknown, empty = false) {
  const url = import.meta.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"];
  const key =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env["SUPABASE_PUBLISHABLE_KEY"];
  try {
    const upstream = await fetch(new URL("/rest/v1/rpc/" + rpc, url), {
      method: "POST",
      redirect: "error",
      headers: {
        apikey: key,
        ...(auth ? { Authorization: auth } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) {
      const error = await upstream.json().catch(() => ({}));
      return failure(
        upstream.status,
        typeof error.code === "string" ? error.code : "upstream_error",
      );
    }
    const body = await upstream.text();
    return new Response(empty ? "null" : body || "null", { headers });
  } catch {
    return failure(503, "unavailable");
  }
}
