import { smallJson, teamRpc } from "./team-api.server";
import { isGzip, isTextDocument } from "./media-text";
import { extension, matchesFile, mediaTypes, mediaPrefix, uploadLimit } from "./media-formats";
const canonical = /^[a-f0-9]{64}\.[a-z0-9]{3,4}$/;
const staged = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.[a-z0-9]{3,4}$/;
const inbox = "site-media-inbox",
  assets = "site-media-assets";
const config = () => ({
  base: import.meta.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"],
  key: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || process.env["SUPABASE_PUBLISHABLE_KEY"],
});
const error = (status: number) =>
  Response.json(
    { error: "media_unavailable" },
    { status, headers: { "Cache-Control": "private,no-store" } },
  );
async function readBytes(res: Response) {
  if (!res.body || Number(res.headers.get("content-length")) > uploadLimit) throw new RangeError();
  const reader = res.body.getReader(),
    parts: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > uploadLimit) {
      await reader.cancel();
      throw new RangeError();
    }
    parts.push(value);
  }
  if (!length) throw new RangeError();
  const bytes = new Uint8Array(length);
  let pos = 0;
  for (const part of parts) {
    bytes.set(part, pos);
    pos += part.length;
  }
  return bytes;
}
export async function finishUpload(req: Request) {
  const auth = req.headers.get("authorization");
  if (req.method !== "POST") return error(405);
  if (!auth?.startsWith("Bearer ")) return error(401);
  if (req.headers.get("origin") !== new URL(req.url).origin) return error(403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return error(415);
  const { base, key } = config(),
    service = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!base || !key || !service) return error(503);
  try {
    const body = await smallJson(req, 1600);
    if (
      !body ||
      typeof body !== "object" ||
      !("path" in body) ||
      typeof body.path !== "string" ||
      !staged.test(body.path)
    )
      return error(400);
    const ext = extension(body.path);
    if (!ext || ext === "mov") return error(415);
    const access = await teamRpc(auth, "cms_access", {});
    if (!access.ok) return error(access.status);
    const member = await access.json();
    if (!member || !["admin", "site_editor", "content_editor"].includes(member.role))
      return error(403);
    const storage = new URL("/storage/v1/object/", base);
    const object = await fetch(new URL("authenticated/" + inbox + "/" + body.path, storage), {
      headers: { apikey: key, Authorization: auth },
      redirect: "error",
      signal: AbortSignal.timeout(45000),
    });
    if (!object.ok) return error(object.status === 404 ? 404 : 403);
    try {
      const bytes = await readBytes(object);
      if (!(await matchesFile(bytes, ext).catch(() => false))) return error(415);
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      const name = digest + "." + ext;
      const storedType =
        isTextDocument(ext) && isGzip(bytes) ? "application/gzip" : mediaTypes[ext];
      const result = await fetch(new URL(assets + "/" + name, storage), {
        method: "POST",
        headers: {
          apikey: service,
          Authorization: "Bearer " + service,
          "Content-Type": storedType,
          "Cache-Control": "max-age=31536000",
          "x-upsert": "false",
        },
        body: bytes,
        redirect: "error",
        signal: AbortSignal.timeout(45000),
      });
      if (!result.ok) {
        const reason = await result.json().catch(() => ({}));
        if (
          reason.error !== "Duplicate" &&
          reason.code !== "ResourceAlreadyExists" &&
          reason.error !== "ResourceAlreadyExists" &&
          reason.statusCode !== "409"
        )
          return error(503);
      }
      const registered = await teamRpc(auth, "editor_media", {
        action: "register",
        args: {
          path: mediaPrefix + name,
          name: "name" in body && typeof body.name === "string" ? body.name.slice(0, 200) : name,
          mime: mediaTypes[ext],
          bytes: bytes.length,
        },
      });
      if (!registered.ok) return error(registered.status);
      return Response.json(
        { url: mediaPrefix + name, asset: await registered.json() },
        { headers: { "Cache-Control": "private,no-store" } },
      );
    } finally {
      await fetch(new URL(inbox, storage), {
        method: "DELETE",
        headers: { apikey: key, Authorization: auth, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [body.path] }),
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});
    }
  } catch (e) {
    return error(e instanceof RangeError ? 413 : e instanceof SyntaxError ? 400 : 503);
  }
}
export async function serveMedia(req: Request, name: string) {
  const ext = extension(name);
  if (!canonical.test(name) || !ext || ext === "mov") return error(404);
  if (req.method !== "HEAD" && req.method !== "GET") return error(405);
  try {
    const headers = new Headers();
    for (const k of ["range", "if-range", "if-none-match", "if-modified-since"]) {
      const v = req.headers.get(k);
      if (v) headers.set(k, v);
    }
    if (isTextDocument(ext)) {
      headers.delete("range");
      headers.delete("if-range");
    }
    const upstream = await fetch(
      new URL("/storage/v1/object/public/" + assets + "/" + name, config().base),
      { method: req.method, headers, redirect: "error", signal: AbortSignal.timeout(45000) },
    );
    if (!upstream.ok && ![304, 416].includes(upstream.status))
      return error(upstream.status >= 500 ? 503 : 404);
    const out = new Headers({
      "Content-Type": mediaTypes[ext],
      "Cache-Control": "public,max-age=31536000,immutable",
      "X-Content-Type-Options": "nosniff",
    });
    for (const k of ["etag", "last-modified", "content-length", "content-range", "accept-ranges"]) {
      const v = upstream.headers.get(k);
      if (v) out.set(k, v);
    }
    if (mediaTypes[ext].startsWith("application/") || isTextDocument(ext)) {
      const filename =
        (new URL(req.url).searchParams.get("name") || "מסמך")
          .slice(0, 110)
          .replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "")
          .replace(/\.[^.]+$/, "")
          .trim() || "מסמך";
      out.set(
        "Content-Disposition",
        'attachment; filename="document.' +
          ext +
          "\"; filename*=UTF-8''" +
          encodeURIComponent(filename + "." + ext),
      );
      out.set("Content-Security-Policy", "sandbox");
    }
    const compressed =
      isTextDocument(ext) &&
      upstream.headers.get("content-type")?.split(";")[0] === "application/gzip";
    if (compressed) {
      out.delete("content-length");
      out.delete("accept-ranges");
    }
    const responseBody =
      compressed && upstream.body
        ? upstream.body.pipeThrough(new DecompressionStream("gzip"))
        : upstream.body;
    return new Response(responseBody, { status: upstream.status, headers: out });
  } catch {
    return error(503);
  }
}
