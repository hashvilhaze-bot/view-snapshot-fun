import { visualScene } from "./visual-scene";
import { inventoryFor } from "./page-assets";
import { normalizeLayers, type LayerRecord } from "./visual-rules";
import { publishedVisual } from "./visual-api.server";
import { isContentAddress } from "./public-address";
import { z } from "zod";
import { docSchema, kindSchema, prefixes } from "./library";
import { smallJson, teamRpc } from "./team-api.server";
import { draftContext } from "./draft-context.server";
import { importSiteDocument, renderSiteDocument, outlineOf } from "./site-document.server";

const payload = z
  .object({
    id: z.string().uuid().nullable(),
    kind: kindSchema,
    doc: docSchema,
    visual: z.boolean().optional(),
    inventory: z.boolean().optional(),
  })
  .strict();
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
export async function previewRequest(req: Request, render: (req: Request) => Promise<Response>) {
  const fail = (status: number) =>
    Response.json({ error: "preview_unavailable" }, { status, headers });
  const auth = req.headers.get("authorization");
  if (req.method !== "POST") return fail(405);
  if (!auth?.startsWith("Bearer ")) return fail(401);
  if (req.headers.get("origin") !== new URL(req.url).origin) return fail(403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415);
  try {
    const parsed = payload.safeParse(await smallJson(req, 500000));
    if (!parsed.success) return fail(400);
    const { kind, id, doc, visual } = parsed.data;
    const check = await teamRpc(auth, "cms_access", {});
    if (!check.ok) return fail(check.status);
    const access = await check.json();
    if (
      !access ||
      !["admin", "site_editor", "content_editor"].includes(access.role) ||
      (access.role === "content_editor" && (!access.types?.includes(kind) || kind === "page"))
    )
      return fail(403);
    if (visual && (!id || access.role === "content_editor")) return fail(403);
    let source: string | null = null;
    if (id) {
      const entry = await teamRpc(auth, "library_read", { item_id: id });
      if (!entry.ok) return fail(entry.status);
      const stored = await entry.json();
      if (!stored || (stored.kind !== kind && access.role === "content_editor")) return fail(403);
      source = stored.source ?? null;
    }
    const prefix = prefixes[kind];
    const candidate =
      source &&
      (kind === "page"
        ? source === doc.path
        : source.startsWith(prefix) || (kind === "destination" && source === "/nepal"))
        ? source
        : doc.path;
    const valid =
      !(kind === "page" && !source && candidate === "/") &&
      isContentAddress(candidate) &&
      (kind === "page" ||
        (kind === "destination" && candidate === "/nepal") ||
        (candidate.startsWith(prefix) && candidate.length > prefix.length));
    const path = valid ? candidate : prefix + "preview-draft";
    const item = {
      state: "published" as const,
      source,
      kind,
      doc: { ...doc, path: doc.path || path },
    };
    return await draftContext.run({ path, item }, async () => {
      const res = await render(
        new Request(new URL(path, req.url), { headers: { Accept: "text/html" } }),
      );
      if (res.status !== 200) return fail(422);
      const document = importSiteDocument(await res.text(), path, source || id || path);
      if (!document.parts.page) return fail(422);
      if (parsed.data.inventory) return Response.json(inventoryFor(document), { headers });
      let draftLayers;
      if (id && access.role !== "content_editor") {
        const reply = await teamRpc(auth, "visual_read", { item_id: id });
        if (!reply.ok) return fail(reply.status);
        const records = (await reply.json()) as Record<string, LayerRecord>;
        if (visual) return Response.json({ document, records }, { headers });
        draftLayers = normalizeLayers(
          Object.fromEntries(Object.entries(records).map(([key, value]) => [key, value.draft])),
        );
      }
      const effective = draftLayers ?? (await publishedVisual(path))?.layers ?? {};
      const scene = visualScene(document, id || path, kind, effective);
      const html = renderSiteDocument(scene.doc, { preview: true, css: scene.css });
      const outline = outlineOf(scene.doc);
      return Response.json(
        {
          html,
          template: document.template,
          outline:
            access.role === "content_editor"
              ? outline.filter((n) => n.id === document.parts.page?.id)
              : outline,
        },
        { headers },
      );
    });
  } catch (error) {
    return fail(error instanceof RangeError ? 413 : error instanceof SyntaxError ? 400 : 503);
  }
}
