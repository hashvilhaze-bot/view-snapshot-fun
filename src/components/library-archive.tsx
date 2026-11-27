import { useRouteContext } from "@tanstack/react-router";
import type { Kind } from "@/lib/library";
import { galleries } from "@/lib/galleries";
import { coverForArticle } from "@/lib/article-cover";
export function LibraryArchive({ kind }: { kind: Kind }) {
  const { cms } = useRouteContext({ from: "__root__" });
  const rows = Object.entries(cms.library ?? {}).filter(
    ([, r]) => r.kind === kind && r.state === "published",
  );
  if (!rows.length) return null;
  return (
    <div className="site-frame archive-grid library-public-section">
      {rows.map(([path, r]) => {
        const slug = (r.source ?? path).split("/").pop() ?? "",
          photo = kind === "article" ? coverForArticle(slug) : galleries[slug]?.[0];
        return (
          <a key={path} href={path} className="p-card overflow-hidden">
            {photo && (
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />
            )}
            <div className="p-5">
              <h3 className="p-h3">{r.title}</h3>
              <p>{r.summary}</p>
            </div>
          </a>
        );
      })}
    </div>
  );
}
