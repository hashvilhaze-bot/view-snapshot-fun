import { z } from "zod";
import { teamRpc, smallJson } from "./team-api.server";
import { sitePages } from "./site-pages";
import { fetchPublicConfig } from "./cms";
const known = new Map(sitePages.map((p) => [p.path, p.name]));
export async function visualImpact(req: Request, render: (r: Request) => Promise<Response>) {
  const headers = { "Cache-Control": "private, no-store" };
  const fail = (s: number) => Response.json({ code: "impact_unavailable" }, { status: s, headers });
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return fail(401);
  if (req.method !== "POST" || req.headers.get("origin") !== new URL(req.url).origin)
    return fail(403);
  try {
    const input = z
      .object({ id: z.string().uuid(), scope: z.string().max(90) })
      .strict()
      .parse(await smallJson(req));
    const permission = await teamRpc(auth, "visual_read", { item_id: input.id });
    if (!permission.ok) return fail(permission.status);
    if (!Object.hasOwn(await permission.json(), input.scope)) return fail(403);
    const { library = {} } = await fetchPublicConfig();
    const paths = [...new Set([...known.keys(), ...Object.keys(library)])].filter(
      (p) => !library[p] || library[p]?.state === "published",
    );
    const item = await teamRpc(auth, "library_read", { item_id: input.id });
    if (!item.ok) return fail(item.status);
    const entry = await item.json();
    const [type, name] = input.scope.split(":");
    const kind = (p: string) =>
      library[p]?.kind ??
      (p.startsWith("/treks/") && p !== "/treks/compare"
        ? "trek"
        : p.startsWith("/knowledge/")
          ? "article"
          : p.startsWith("/experiences/")
            ? "experience"
            : p.startsWith("/destinations/") || p === "/nepal"
              ? "destination"
              : "page");
    let result = paths.filter((p) =>
      type === "page" ? p === entry.published?.path : type === "template" ? kind(p) === name : true,
    );
    if (type === "card") {
      const found = new Set<string>();
      let cursor = 0;
      await Promise.all(
        Array.from({ length: 4 }, async () => {
          while (cursor < result.length) {
            const path = result[cursor++]!;
            const response = await render(
              new Request(new URL(path, req.url), { headers: { Accept: "text/html" } }),
            );
            if (response.ok && (await response.text()).includes('data-site-card="' + name + '"'))
              found.add(path);
          }
        }),
      );
      result = result.filter((p) => found.has(p));
    }
    return Response.json(
      result.map((path) => ({ path, title: library[path]?.title || known.get(path) || path })),
      { headers },
    );
  } catch {
    return fail(400);
  }
}
