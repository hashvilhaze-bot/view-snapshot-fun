import { AsyncLocalStorage } from "node:async_hooks";
import { appPages } from "./public-address";
import { publishedVisual } from "./visual-api.server";
import { importSiteDocument } from "./site-document.server";
import { renderFragment } from "./site-html";
import { visualScene } from "./visual-scene";
import type { ManagedChrome } from "./visual-chrome";
type Renderer = (path: string) => Promise<ManagedChrome | null>;
export const chromeContext = new AsyncLocalStorage<Renderer>();
export async function makeChrome(
  path: string,
  render: (req: Request) => Promise<Response>,
  origin: string,
) {
  if (!appPages.has(path)) return null;
  const visual = await publishedVisual(path);
  if (!visual || !Object.keys(visual.layers).length) return null;
  // Render the current route's original shell once. Its React form remains mounted by the router.
  return chromeContext.run(
    async () => null,
    async () => {
      const res = await render(
        new Request(new URL(path, origin), { headers: { Accept: "text/html" } }),
      );
      if (!res.ok) return null;
      const base = importSiteDocument(await res.text(), path, visual.source || visual.id),
        scene = visualScene(base, visual.id, visual.kind, visual.layers);
      return {
        page: {
          id: visual.id,
          layers: Object.fromEntries(
            Object.entries(visual.layers).filter(([k]) => k.startsWith("page:")),
          ),
        },
        header: renderFragment(scene.doc, { reference: "header" }),
        footer: renderFragment(scene.doc, { reference: "footer" }),
        css: scene.css,
      };
    },
  );
}
