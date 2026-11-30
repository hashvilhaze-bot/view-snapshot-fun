import { FormattedText } from "./formatted-text";
import { EditorialElement } from "./editorial-element";
import type { LibraryDoc } from "@/lib/library";
export function LibrarySections({ sections }: { sections: LibraryDoc["sections"] }) {
  return (
    <>
      {sections.map((s) => {
        const Heading = s.level ?? "h2";
        return (
          <section
            data-site-key={s.id}
            data-site-bind={"sections." + s.id}
            className="site-frame site-reading library-public-section"
            key={s.id}
            id={s.id}
          >
            {s.title && <Heading className={Heading === "h2" ? "p-h2" : "p-h3"}>{s.title}</Heading>}
            {s.blocks.map((b, i) => {
              const Sub = typeof b === "object" && "heading" in b ? (b.level ?? "h3") : "h3";
              return typeof b === "string" ? (
                <p key={i}>
                  <FormattedText text={b} runs={s.formats?.[i]} />
                </p>
              ) : "type" in b ? (
                <EditorialElement key={i} block={b} formats={s.formats?.[i]} />
              ) : (
                <Sub className={Sub === "h2" ? "p-h2" : "p-h3"} key={i}>
                  {b.heading}
                </Sub>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
