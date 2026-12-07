import { FormattedText } from "@/components/formatted-text";
import { Breadcrumbs, MatchPrompt } from "@/components/content-navigation";
import { breadcrumbData, structuredData } from "@/lib/navigation-meta";
import { PUBLIC_ORIGIN, managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Card, Gallery, Insight, PageHero, Section } from "@/components/page";
import { findCatalogItem } from "@/lib/catalog";
import { experiences } from "@/lib/content";
import { LibrarySections } from "@/components/library-sections";
import { galleries } from "@/lib/galleries";
import { saveTripContext } from "@/lib/trip-context";

export const Route = createFileRoute("/experiences/$slug")({
  loader: ({ params, context }) => {
    if (context.item?.kind === "experience") {
      const { doc, source } = context.item;
      return {
        item: {
          slug: params.slug,
          name: doc.title,
          intro: doc.summary,
          kicker: doc.fields["kicker"] ?? "",
          teaser: doc.fields["teaser"] ?? "",
          surprise: doc.fields["surprise"] ?? "",
          combine: doc.fields["combine"] ?? "",
          details: [] as string[],
        },
        sections: doc.sections,
        originalSlug: source?.split("/").pop() ?? params.slug,
      };
    }
    const item = experiences.find((e) => e.slug === params.slug);
    if (!item) throw notFound();
    return { item, sections: null, originalSlug: item.slug };
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) {
      return { meta: [{ title: "לא נמצא" }, { name: "robots", content: "noindex" }] };
    }
    const { item } = loaderData;
    return {
      ...managedMeta(
        match.context.cms,
        item.name + " | " + item.kicker + " | השביל הזה",
        item.intro,
        "/experiences/" + item.slug,
        "article",
        galleries[item.slug]?.[0]?.src,
      ),
      scripts: [
        breadcrumbData("experiences", item.slug, item.name),
        structuredData({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: item.name,
          description: item.intro,
          inLanguage: "he",
          mainEntityOfPage: PUBLIC_ORIGIN + "/experiences/" + item.slug,
          image: galleries[item.slug]?.[0]?.src
            ? new URL(galleries[item.slug]![0]!.src, PUBLIC_ORIGIN).href
            : undefined,
        }),
      ],
    };
  },
  component: ExperiencePage,
});

function ExperiencePage() {
  const formats = Route.useRouteContext().item?.doc.fieldFormats;
  const { item, sections, originalSlug } = Route.useLoaderData();
  const photos = galleries[originalSlug] ?? [];
  const catalogItem = findCatalogItem("experience", item.slug);
  const facts: { label: string; value: string }[] = [];
  if (catalogItem?.category) facts.push({ label: "עולם תוכן", value: catalogItem.category });
  if (catalogItem?.totalDaysMin) {
    facts.push({
      label: "כמה ימים לתכנן",
      value: catalogItem.totalDaysMin === 1 ? "יום אחד" : `${catalogItem.totalDaysMin} ימים ומעלה`,
    });
  }
  if (catalogItem) {
    facts.push({ label: "אופי", value: catalogItem.physical ? "כולל פעילות גופנית" : "רגוע" });
  }

  return (
    <>
      <Breadcrumbs group="experiences" slug={item.slug} name={item.name} />
      <PageHero
        kicker={item.kicker}
        title={item.name}
        lead={item.intro}
        image={photos[0]?.src}
        imageAlt={photos[0]?.alt}
      />

      {photos.length > 1 && (
        <Section>
          <Gallery photos={photos.slice(1)} />
        </Section>
      )}

      {facts.length > 0 && (
        <Section>
          <Card>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-[0.75rem] uppercase tracking-wide text-ink/80">{f.label}</dt>
                  <dd className="mt-0.5 text-[0.9375rem] font-medium">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </Section>
      )}

      <Section title="מה יש שם">
        <Insight text={<FormattedText text={item.surprise} runs={formats?.["surprise"]} />} />
        <ul className="mt-4 space-y-3">
          {item.details.map((d) => (
            <li key={d} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink/75">
              <span className="font-bold text-saffron">·</span>
              {d}
            </li>
          ))}
        </ul>
      </Section>

      {sections && <LibrarySections sections={sections} />}
      <Section title="משתלב טוב עם...">
        <Card>
          <p className="text-[0.9375rem] leading-relaxed text-ink/75">
            {<FormattedText text={item.combine} runs={formats?.["combine"]} />}
          </p>
          <p className="mt-4">
            <Link to="/treks" className="text-[0.84375rem] font-semibold text-saffron">
              לפרטי המסלולים ←
            </Link>
          </p>
        </Card>
      </Section>

      {/* One primary action: the experience is already part of the request. */}
      <Section className="!pb-12">
        <Card className="text-center">
          <p className="text-[0.84375rem] leading-relaxed text-ink/70">
            הבקשה תכלול את החוויה הזו — לא נבקש לבחור אותה שוב.
          </p>
          <div className="mt-3">
            <Link
              to="/quote"
              search={{ experience: item.slug }}
              data-trip-experience={item.slug}
              data-trip-name={item.name}
              data-trip-summary={item.name + " — " + item.kicker}
              onClick={() =>
                saveTripContext({
                  source: "experience-page",
                  selected: [{ kind: "experience", slug: item.slug, name: item.name }],
                  directions: [item.name],
                  summary: `${item.name} — ${item.kicker}`,
                })
              }
              className="inline-block rounded-control bg-saffron px-6 py-3.5 text-[0.9375rem] font-semibold text-parchment"
            >
              הבקשה כוללת: {item.name}
            </Link>
          </div>
        </Card>
      </Section>

      <Section>
        <MatchPrompt />
      </Section>
    </>
  );
}
