import { EditorialElement } from "./editorial-element";
import type { LibraryDoc } from "@/lib/library";
export function LibrarySections({ sections }: { sections: LibraryDoc["sections"] }) {
  return (
    <>
      {sections.map((s) => (
        <section
          data-site-key={s.id}
          data-site-bind={"sections." + s.id}
          className="site-frame site-reading library-public-section"
          key={s.id}
          id={s.id}
        >
          {s.title && <h2 className="p-h2">{s.title}</h2>}
          {s.blocks.map((b, i) =>
            typeof b === "string" ? (
              <p key={i}>{b}</p>
            ) : "type" in b ? (
              <EditorialElement key={i} block={b} />
            ) : (
              <h3 className="p-h3" key={i}>
                {b.heading}
              </h3>
            ),
          )}
        </section>
      ))}
    </>
  );
}
