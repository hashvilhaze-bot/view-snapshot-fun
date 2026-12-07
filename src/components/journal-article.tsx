import { EditorialElement } from "./editorial-element";
import { FormattedText } from "./formatted-text";
import { journalRuns, storedRuns, type RichSpan } from "@/lib/inline-text";
import { useRouteContext } from "@tanstack/react-router";
import "@/journal.css";
import { Breadcrumbs } from "./content-navigation";
import { RelatedArchive } from "./archive-cards";
import { type Article } from "@/lib/content";
import type { JournalMeta } from "@/lib/journal/catalog";
import type { ArticleChapter, JournalBody } from "@/lib/journal/load";
import { journalPhotos, type JournalPhoto, type PhotoKey } from "@/lib/journal/photos";

export function RichParagraph({
  text,
  runs,
}: {
  text: string;
  runs?: RichSpan[] | null | undefined;
}) {
  const spans = storedRuns(text, runs) ?? journalRuns(text);
  return (
    <p>
      <FormattedText text={spans.map((s) => s.text).join("")} runs={spans} />
    </p>
  );
}
function Photo({ id, cover = false }: { id: PhotoKey; cover?: boolean }) {
  const photo: JournalPhoto = journalPhotos[id];
  return (
    <figure
      data-editor-photo={cover ? "cover" : "gallery"}
      className={cover ? "jr-cover" : "jr-photo"}
    >
      <img
        src={photo.src}
        srcSet={photo.srcSet}
        sizes={cover ? "(min-width: 56rem) 46vw, 100vw" : "(min-width: 56rem) 44rem, 94vw"}
        width={1200}
        height={800}
        alt={photo.alt}
        loading={cover ? "eager" : "lazy"}
        fetchPriority={cover ? "high" : "auto"}
      />
      <figcaption>
        {photo.name}
        <span>
          {" "}
          ·{" "}
          <a href={photo.source}>
            צילום <bdi>{photo.author}</bdi>
          </a>{" "}
          ·{" "}
          <a href={photo.licenseUrl}>
            <bdi>{photo.license}</bdi>
          </a>
        </span>
      </figcaption>
    </figure>
  );
}
function ChapterLinks({ chapters }: { chapters: ArticleChapter[] }) {
  return (
    <ol>
      {chapters.map((section) => (
        <li key={section.id}>
          <a href={"#" + section.id}>{section.title}</a>
        </li>
      ))}
    </ol>
  );
}
export function ArticleContents({ chapters }: { chapters: ArticleChapter[] }) {
  return (
    <nav className="jr-contents" aria-label="תוכן העניינים">
      <div className="jr-side">
        <p>במאמר הזה</p>
        <ChapterLinks chapters={chapters} />
      </div>
      <details className="jr-mobile">
        <summary>תוכן העניינים</summary>
        <ChapterLinks chapters={chapters} />
      </details>
    </nav>
  );
}
export function JournalArticle({
  article,
  meta,
  body,
}: {
  article: Article;
  meta: JournalMeta;
  body: JournalBody;
}) {
  const { item } = useRouteContext({ from: "__root__" });
  return (
    <article className="journal" lang="he" dir="rtl">
      <Breadcrumbs group="knowledge" slug={article.slug} name={article.title} />
      <div className="site-frame jr-intro">
        <div className="jr-heading motion-hero">
          <p className="jr-meta">
            {article.kicker} <span aria-hidden="true">·</span> {meta.minutes} דקות קריאה
          </p>
          <h1 data-site-bind="title" className="p-h1">
            {article.title}
          </h1>
          <p className="jr-deck" data-site-bind="summary">
            <FormattedText text={article.summary} runs={item?.doc.summaryRich} />
          </p>
        </div>
        <Photo id={meta.cover} cover />
      </div>
      <div className="site-frame jr-layout">
        <ArticleContents chapters={body.sections} />
        <div className="jr-body">
          {body.intro.map((text, i) => (
            <RichParagraph key={i} text={text} runs={body.introFormats?.[i]} />
          ))}
          {body.sections.map((section) => {
            const Heading = section.level ?? "h2";
            return (
              <section key={section.id} id={section.id} aria-labelledby={section.id + "-heading"}>
                <Heading id={section.id + "-heading"}>{section.title}</Heading>
                {section.blocks.map((block, i) => {
                  const Sub =
                    typeof block === "object" && "heading" in block ? (block.level ?? "h3") : "h3";
                  return typeof block === "string" ? (
                    <RichParagraph key={i} text={block} runs={section.formats?.[i]} />
                  ) : "type" in block ? (
                    <EditorialElement key={i} block={block} formats={section.formats?.[i]} />
                  ) : (
                    <Sub key={i}>{block.heading}</Sub>
                  );
                })}
                {meta.photos[section.id] && <Photo id={meta.photos[section.id]!} />}
              </section>
            );
          })}
        </div>
      </div>
      <RelatedArchive article={article} />
    </article>
  );
}
