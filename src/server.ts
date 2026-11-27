import "./lib/error-capture";
import { sitePages } from "./lib/site-pages";
import { fetchPublicConfig } from "./lib/cms";
import { PUBLIC_ORIGIN } from "./lib/public-meta";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/api/admin/")) {
      const { teamApi } = await import("./lib/team-api.server");
      return teamApi(request, path.slice("/api/admin/".length));
    }
    if (new URL(request.url).pathname === "/sitemap.xml") {
      const { pages, library = {} } = await fetchPublicConfig();
      const paths = [...new Set([...sitePages.map((p) => p.path), ...Object.keys(library)])].filter(
        (path) =>
          !pages[path]?.noindex &&
          (!library[path] || library[path]?.state === "published") &&
          (!pages[path]?.canonical || pages[path]?.canonical === PUBLIC_ORIGIN + path),
      );
      const urls = paths
        .map((path) => "<url><loc>" + PUBLIC_ORIGIN + path + "</loc></url>")
        .join("\n");
      return new Response(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          urls +
          "</urlset>",
        { headers: { "Content-Type": "application/xml; charset=utf-8" } },
      );
    }
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      if (path === "/admin" || path.startsWith("/admin/")) {
        const result = new Response(response.body, response);
        result.headers.set("Cache-Control", "private, no-store");
        result.headers.set("X-Robots-Tag", "noindex, nofollow");
        return result;
      }
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
