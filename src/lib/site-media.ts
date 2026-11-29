// Content stored by editors needs a stable address across development and production builds.
const images = import.meta.glob<string>("../assets/**/*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});
export function bundledMediaUrl(path: string) {
  if (!path.startsWith("/media/site/")) return undefined;
  return images["../assets/" + path.slice("/media/site/".length)];
}
