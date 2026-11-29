import { createIsomorphicFn } from "@tanstack/react-start";
export interface ManagedChrome {
  page?: { id: string; layers: import("./visual-rules").Layers };
  header: string;
  footer: string;
  css: string;
}
export const loadManagedChrome = createIsomorphicFn()
  .server(
    async (path: string) =>
      (await import("./visual-chrome.server")).chromeContext.getStore()?.(path) ?? null,
  )
  .client(async (path: string): Promise<ManagedChrome | null> => {
    try {
      const response = await fetch("/api/public/visual-chrome?path=" + encodeURIComponent(path), {
        signal: AbortSignal.timeout(4000),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  });
