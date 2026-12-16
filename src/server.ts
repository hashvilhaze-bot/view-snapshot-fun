import { appPages } from "./lib/public-address";
import { usesPublicDocument } from "./lib/public-address";
import "./lib/error-capture";
import { sitePages } from "./lib/site-pages";
import { fetchPublicConfig } from "./lib/cms";
import { normalizePath, redirectTarget } from "./lib/site-controls";
import { PUBLIC_ORIGIN, currentAddress } from "./lib/public-meta";
import { adminAddress, adminEntry } from "./lib/admin-address";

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

function missingResponse(response: Response, method: string) {
  const result = new Response(method === "HEAD" ? null : response.body, {
    status: 404,
    headers: response.headers,
  });
  result.headers.set("X-Robots-Tag", "noindex, follow");
  return result;
}
const siteServer = {
  async fetch(request: Request, env: unknown, ctx: unknown): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "GET" || request.method === "HEAD") {
      if (/^\/admin(?:\/|$)/.test(path))
        return new Response(null, {
          status: 308,
          headers: { Location: adminAddress(path) + url.search },
        });
      if (/^\/(?:auth|profile)\/?$/.test(path) || path === adminEntry.slice(0, -1))
        return new Response(null, {
          status: 308,
          headers: { Location: adminEntry + (path.startsWith("/admin") ? url.search : "") },
        });
    }
    // The router trims a trailing slash before its loaders see the original request.
    if (
      path.length > 1 &&
      path.endsWith("/") &&
      (request.method === "GET" || request.method === "HEAD") &&
      normalizePath(path)
    ) {
      const cms = await fetchPublicConfig();
      const target = redirectTarget(path, cms.controls?.site_redirects?.items ?? [], cms.library);
      if (target)
        return new Response(null, {
          status: 301,
          headers: { Location: encodeURI(target) + url.search },
        });
    }
    if (path === "/api/submit") {
      const { submitForm } = await import("./lib/submit.server");
      return submitForm(request);
    }
    if (path.startsWith("/media/site/")) {
      if (request.method !== "GET" && request.method !== "HEAD")
        return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
      const { bundledMediaUrl } = await import("./lib/site-media");
      const url = bundledMediaUrl(path);
      return url
        ? new Response(null, {
            status: 307,
            headers: { Location: url, "Cache-Control": "public, max-age=300" },
          })
        : new Response(null, { status: 404 });
    }
    if (path === "/api/admin/media-catalog") {
      const { mediaCatalog } = await import("./lib/media-catalog.server");
      return mediaCatalog(request);
    }
    if (path === "/api/admin/media") {
      const { finishUpload } = await import("./lib/media-storage.server");
      return finishUpload(request);
    }
    if (path.startsWith("/media/files/")) {
      const { serveMedia } = await import("./lib/media-storage.server");
      return serveMedia(request, path.slice("/media/files/".length));
    }
    if (path === "/api/admin/visual" || path === "/api/admin/visual-read") {
      const { visualWrite } = await import("./lib/visual-api.server");
      return visualWrite(request);
    }
    if (path === "/api/admin/visual-impact") {
      const { visualImpact } = await import("./lib/visual-impact.server");
      return visualImpact(request, async (r) => (await getServerEntry()).fetch(r, env, ctx));
    }
    if (path === "/api/admin/site-doc") {
      const { previewRequest } = await import("./lib/site-preview.server");
      return previewRequest(request, async (internal) =>
        (await getServerEntry()).fetch(internal, env, ctx),
      );
    }
    if (path.startsWith("/api/admin/")) {
      const { teamApi } = await import("./lib/team-api.server");
      return teamApi(request, path.slice("/api/admin/".length));
    }
    if (path === "/api/public/visual-chrome") {
      const address = new URL(request.url).searchParams.get("path") ?? "";
      if (request.method !== "GET" || !appPages.has(address))
        return new Response(null, { status: 404 });
      const { makeChrome } = await import("./lib/visual-chrome.server"),
        handler = await getServerEntry();
      return Response.json(
        await makeChrome(
          address,
          async (r) => handler.fetch(r, env, ctx),
          new URL(request.url).origin,
        ),
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (new URL(request.url).pathname === "/sitemap.xml") {
      const { pages, library = {}, controls } = await fetchPublicConfig();
      const redirects = new Set(controls?.site_redirects?.items?.map((row) => row.from));
      const paths = [...new Set([...sitePages.map((p) => p.path), ...Object.keys(library)])].filter(
        (path) =>
          path !== "/404" &&
          !pages[path]?.noindex &&
          !redirects.has(path) &&
          (!library[path] || library[path]?.state === "published") &&
          (!pages[path]?.canonical ||
            currentAddress(pages[path]?.canonical || "") === PUBLIC_ORIGIN + path),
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
      const route = path.replace(/\/$/, "");
      let response: Response;
      if (appPages.has(route)) {
        const { chromeContext, makeChrome } = await import("./lib/visual-chrome.server");
        response = await chromeContext.run(
          (p) =>
            makeChrome(p, async (r) => handler.fetch(r, env, ctx), new URL(request.url).origin),
          () => handler.fetch(request, env, ctx),
        );
      } else response = await handler.fetch(request, env, ctx);
      if (
        response.status === 404 &&
        path !== "/404" &&
        normalizePath(path) &&
        (request.method === "GET" || request.method === "HEAD")
      ) {
        return missingResponse(
          await siteServer.fetch(
            new Request(new URL("/404", url), {
              method: request.method,
              headers: { Accept: "text/html" },
            }),
            env,
            ctx,
          ),
          request.method,
        );
      }
      if (
        usesPublicDocument(path) &&
        request.method === "GET" &&
        response.status === 200 &&
        response.headers.get("content-type")?.includes("text/html")
      ) {
        const { importSiteDocument, renderSiteDocument } =
          await import("./lib/site-document.server");
        const { publishedVisual } = await import("./lib/visual-api.server");
        const [source, visual] = await Promise.all([response.text(), publishedVisual(path)]);
        const doc = importSiteDocument(source, path, visual?.source || visual?.id || path);
        const runtime = doc.runtime;
        if (runtime && doc.parts.page) {
          const headers = new Headers(response.headers);
          headers.delete("content-length");
          headers.delete("link");
          headers.delete("etag");
          const scene =
            visual && Object.keys(visual.layers).length
              ? (await import("./lib/visual-scene")).visualScene(
                  doc,
                  visual.id,
                  visual.kind,
                  visual.layers,
                )
              : null;
          return new Response(
            renderSiteDocument(scene?.doc ?? doc, { runtime, css: scene?.css ?? "" }),
            {
              status: response.status,
              headers,
            },
          );
        }
        return new Response(source, response);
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

const editorPreviewHosts = new Set([
  "id-preview--31592ec4-b87a-4f6d-acb6-2d8aac792a46.lovable.app",
  "31592ec4-b87a-4f6d-acb6-2d8aac792a46.lovableproject.com",
  "preview--this-path-napal.lovable.app",
]);

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);
    const response = await siteServer.fetch(request, env, ctx);
    const result =
      url.pathname === "/404" && response.status === 200
        ? missingResponse(response, request.method)
        : new Response(response.body, response);
    result.headers.set("X-Content-Type-Options", "nosniff");
    if (/^\/(admin(?:-5452)?|auth|profile)(\/|$)/i.test(url.pathname)) {
      result.headers.set("Cache-Control", "private, no-store");
      result.headers.set("X-Robots-Tag", "noindex, nofollow");
      result.headers.set("Referrer-Policy", "no-referrer");
      const ancestors = editorPreviewHosts.has(url.hostname)
        ? "'self' https://lovable.dev"
        : "'self'";
      result.headers.append("Content-Security-Policy", `frame-ancestors ${ancestors}`);
      result.headers.set("X-Frame-Options", "SAMEORIGIN");
    } else if (!result.headers.has("Referrer-Policy")) {
      result.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    }
    if (result.headers.get("content-type")?.includes("text/html"))
      result.headers.append("Content-Security-Policy", "base-uri 'self'; object-src 'none'");
    return result;
  },
};
