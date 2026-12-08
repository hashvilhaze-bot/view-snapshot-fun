import { journalPhotos } from "./journal/photos";
import khopra from "@/assets/gallery/khopra-danda.jpg";
import { editorialMediaUrl } from "./editorial-photos";
// Content stored by editors needs a stable address across development and production builds.
const images = import.meta.glob<string>("../assets/**/*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});
export function bundledMediaUrl(path: string) {
  if (!path.startsWith("/media/site/")) return undefined;
  if (path === "/media/site/destinations/bhutan.jpg") return journalPhotos.monastery.src;
  if (path === "/media/site/hero-himalaya.jpg") return journalPhotos.mountain.src;
  if (path === "/media/site/valley-golden.jpg") return khopra;
  return editorialMediaUrl(path) ?? images["../assets/" + path.slice("/media/site/".length)];
}
