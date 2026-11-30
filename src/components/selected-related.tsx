import type { PublicConfig } from "@/lib/cms";
import { relatedOptions, resolveRelated } from "@/lib/related-content";
import { singular } from "@/lib/library";
export function SelectedRelated({
  cms,
  paths,
  current,
}: {
  cms: PublicConfig;
  paths: string[];
  current: string;
}) {
  const options = new Map(relatedOptions(cms).map((o) => [o.path, o]));
  const items = [...new Set(paths.map((p) => resolveRelated(cms, p)))]
    .filter((p) => p !== current)
    .flatMap((p) => options.get(p) ?? []);
  if (!items.length) return null;
  return (
    <section className="site-frame p-section" aria-label="תכנים קשורים">
      <h2 className="p-h2">תכנים קשורים</h2>
      <div className="archive-grid">
        {items.map((o) => (
          <a key={o.path} className="archive-card selected-related-card" href={o.path}>
            {o.image && <img src={o.image} alt="" loading="lazy" />}
            <div>
              <span className="p-kicker">{singular[o.kind]}</span>
              <h3 className="p-h3">{o.name}</h3>
              {o.summary && <p>{o.summary}</p>}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
