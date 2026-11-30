import { FormattedText } from "@/components/formatted-text";
import { coverForArticle } from "@/lib/article-cover";
import { managedMeta } from "@/lib/public-meta";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { Insight, PageHero } from "@/components/page";
import { breadcrumbData } from "@/lib/navigation-meta";
import { Breadcrumbs } from "@/components/content-navigation";
import { RelatedArchive } from "@/components/archive-cards";
import { articles } from "@/lib/content";
import { loadJournal } from "@/lib/journal/load";
import { JournalArticle } from "@/components/journal-article";
import { LibrarySections } from "@/components/library-sections";
import { knowledgeCategories, type Article } from "@/lib/content";

export const Route = createFileRoute("/knowledge/$slug")({
  loader: async ({ params, context }) => {
    const pub = context.item;
    if (pub?.kind === "article") {
      const d = pub.doc,
        slug = pub.source?.split("/").pop() ?? params.slug,
        original = articles.find((a) => a.slug === slug);
      const category =
        knowledgeCategories.find((c) => c === d.fields["category"]) ??
        original?.category ??
        knowledgeCategories[0];
      const article: Article = {
        ...original,
        slug: params.slug,
        title: d.title,
        summary: d.summary,
        kicker: d.fields["kicker"] ?? "",
        category,
        quickAnswer: d.fields["quickAnswer"] ?? "",
        body: [],
      };
      const intro = d.sections.find(
        (s) => s.id === "intro" && !s.title && s.blocks.every((b) => typeof b === "string"),
      );
      const body = original?.journal
        ? {
            introFormats: intro?.formats,
            intro: intro?.blocks.filter((b): b is string => typeof b === "string") ?? [],
            sections: d.sections.filter((s) => s !== intro),
          }
        : undefined;
      return { article, body, sections: d.sections, originalSlug: slug };
    }
    const article = articles.find((a) => a.slug === params.slug);
    if (!article) throw notFound();
    const body = article.journal ? await loadJournal(article.slug) : undefined;
    if (article.journal && !body) throw notFound();
    return { article, body, sections: null, originalSlug: article.slug };
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) {
      return { meta: [{ title: "לא נמצא" }, { name: "robots", content: "noindex" }] };
    }
    const { article } = loaderData;
    const meta = managedMeta(
      match.context.cms,
      article.title + (article.journal ? " | השביל הזה" : " | מדריכים לנפאל | השביל הזה"),
      article.summary,
      "/knowledge/" + article.slug,
      "article",
      coverForArticle(loaderData.originalSlug)?.src,
    );
    return {
      ...meta,
      scripts: [
        breadcrumbData("knowledge", article.slug, article.title),
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.summary,
            inLanguage: "he",
            publisher: { "@type": "Organization", name: "השביל הזה" },
            isPartOf: {
              "@type": "CollectionPage",
              name: "מרכז הידע",
              url: new URL("/knowledge", meta.links[0]!.href).href,
            },
            articleSection: article.category,
            image: meta.meta.find((tag) => "property" in tag && tag.property === "og:image")
              ?.content,
            mainEntityOfPage: meta.links[0]!.href,
          }).replace(/</g, "\\u003c"),
        },
      ],
    };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const formats = Route.useRouteContext().item?.doc.fieldFormats;
  const { article, body, sections, originalSlug } = Route.useLoaderData();
  if (article.journal && body)
    return <JournalArticle article={article} meta={article.journal} body={body} />;
  const cover = coverForArticle(originalSlug);
  return (
    <article className="short-article">
      <Breadcrumbs group="knowledge" slug={article.slug} name={article.title} />
      <PageHero
        kicker={article.kicker}
        title={article.title}
        lead={article.summary}
        image={cover?.src}
        imageAlt={cover?.alt}
      />
      <div className="site-frame short-reading">
        <div>
          {article.quickAnswer && (
            <Insight
              title="בקצרה"
              text={<FormattedText text={article.quickAnswer} runs={formats?.["quickAnswer"]} />}
            />
          )}
          {article.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
      {sections && <LibrarySections sections={sections} />}
      <RelatedArchive article={article} />
    </article>
  );
}
