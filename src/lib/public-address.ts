export const appPages = new Set(["/treks/compare", "/quote", "/match"]);
export function isContentAddress(path: string) {
  return (
    path === "/" ||
    /^\/(?!admin(?:-5452)?(?:\/|$)|trip-file(?:\/|$)|api(?:\/|$)|auth(?:\/|$)|profile(?:\/|$)|pilot(?:\/|$)|design-guide(?:\/|$))[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?$/.test(
      path,
    )
  );
}
export function usesPublicDocument(path: string) {
  return isContentAddress(path) && !appPages.has(path.replace(/\/$/, ""));
}
