import { formattedLines } from "@/lib/inline-text";
import { FormattedText } from "@/components/formatted-text";
import { Insight } from "@/components/page";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ContactCtas } from "@/components/renewed/contact-ctas";
import { TrekComparePrompt } from "@/components/trek-compare-prompt";
import { treks } from "@/lib/content";
import { publishedCatalog } from "@/lib/published-catalog";
import { galleries } from "@/lib/galleries";
import { examples, faqSchema, trekFaq } from "@/lib/treks/itineraries";
import { FaqList } from "@/components/renewed/faq";
import { Itinerary } from "@/components/renewed/itinerary";
import { Breadcrumbs, MatchLink } from "@/components/content-navigation";
import { breadcrumbData, structuredData } from "@/lib/navigation-meta";
import { ArticleCard } from "@/components/archive-cards";
import { managedMeta, PUBLIC_ORIGIN } from "@/lib/public-meta";
import { publishedExample } from "@/lib/treks/editor-content";
import { LibrarySections } from "@/components/library-sections";

export const Route = createFileRoute("/treks/$slug")({
  loader: async ({ params, context }) => {
    if (params.slug === "pokhara-hills")
      throw redirect({ to: "/experiences/$slug", params: { slug: "pokhara" }, statusCode: 301 });
    if (context.item?.kind === "trek") {
      const { doc, source } = context.item,
        f = doc.fields;
      const lines = (key: string) =>
        (f[key] ?? "")
          .split("\n")
          .map((v) => v.trim())
          .filter(Boolean);
      const trek = {
        slug: params.slug,
        name: doc.title,
        fit: f["fit"] ?? "",
        notFor: f["notFor"] ?? "",
        effortLabel: f["effortLabel"] ?? "",
        character: f["character"] ?? "",
        combine: lines("combine"),
        highlights: lines("highlights"),
        details: lines("preparation"),
        surprise: f["insight"] ?? "",
      };
      const example = {
        description: doc.summary,
        altitude: f["altitude"] ?? "",
        difference: f["difference"] ?? "",
        stages: doc.stages,
        extensions: doc.extensions.map((x) => ({ ...x, stages: x.stages ?? [] })),
      };
      return {
        trek,
        example,
        faq: trekFaq(trek.name, example, trek.fit, trek.combine),
        originalSlug: source?.split("/").pop() ?? params.slug,
        sections: doc.sections,
      };
    }
    const trek = treks.find((t) => t.slug === params.slug);
    const defaults = examples[params.slug];
    if (!trek || !defaults) throw notFound();
    const example = await publishedExample(params.slug, defaults);
    return {
      trek,
      example,
      faq: trekFaq(trek.name, example, trek.fit, trek.combine),
      originalSlug: params.slug,
      sections: null,
    };
  },
  head: ({ loaderData, match }) => ({
    ...(loaderData
      ? managedMeta(
          match.context.cms,
          loaderData.trek.name + " | טרקים בנפאל | השביל הזה",
          loaderData.example.description,
          "/treks/" + loaderData.trek.slug,
          "article",
          galleries[loaderData.originalSlug]?.[0]?.src,
        )
      : { meta: [{ name: "robots", content: "noindex" }] }),
    scripts: loaderData
      ? [
          breadcrumbData("treks", loaderData.trek.slug, loaderData.trek.name),
          structuredData({
            "@context": "https://schema.org",
            "@type": "TouristTrip",
            name: loaderData.trek.name,
            description: loaderData.example.description,
            url: PUBLIC_ORIGIN + "/treks/" + loaderData.trek.slug,
            itinerary: {
              "@type": "ItemList",
              itemListElement: loaderData.example.stages.map((stage, i) => ({
                "@type": "ListItem",
                position: i + 1,
                item: { "@type": "Place", name: stage.end },
                description: stage.story,
              })),
            },
          }),
          {
            type: "application/ld+json",
            children: JSON.stringify(faqSchema(loaderData.faq)).replace(/</g, "\\u003c"),
          },
        ]
      : [],
  }),
  component: TrekPage,
});

function TrekPage() {
  const { item: pageItem } = Route.useRouteContext();
  const { trek, example, faq, originalSlug, sections } = Route.useLoaderData();
  const reading = publishedCatalog(Route.useRouteContext().cms).articles.filter((a) =>
    a.journal?.treks.includes(originalSlug),
  );
  const doc = pageItem?.doc;
  const format = (key: string, value: string) => (
    <FormattedText text={value} runs={doc?.fieldFormats?.[key]} />
  );
  const items = (key: string, defaults: string[]) =>
    formattedLines(doc?.fields[key] ?? defaults.join("\n"), doc?.fieldFormats?.[key]).map(
      (line, i) => (
        <li key={i}>
          <FormattedText {...line} />
        </li>
      ),
    );
  const photos = galleries[originalSlug] ?? [];
  const hero = photos[0];
  const facts: [string, string, string?][] = [
    [
      "ימי הליכה במסלול המוצע",
      doc?.fields["walkingDays"] || String(example.stages.filter((s) => s.kind === "walk").length),
      "walkingDays",
    ],
    ["סך ימי המסלול", doc?.fields["totalDays"] || String(example.stages.length), "totalDays"],
    ["קושי", trek.effortLabel, "effortLabel"],
    ["הנקודה הגבוהה במסלול המוצע", example.altitude, "altitude"],
    ["אופי האזור", trek.character, "character"],
  ];
  return (
    <>
      <Breadcrumbs group="treks" slug={trek.slug} name={trek.name} />
      <section className="p-wrap pt-6">
        <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="motion-hero">
            <p className="p-kicker">טרק בנפאל</p>
            <h1 className="p-h1 mt-2">{trek.name}</h1>
            <p className="p-lead mt-4">
              <FormattedText text={example.description} runs={pageItem?.doc.summaryRich} />
            </p>
            <div className="mt-7 motion-actions">
              <ContactCtas trek={trek.slug} />
            </div>
          </div>
          {hero && (
            <figure data-editor-photo="cover" className="m-0">
              <img
                src={hero.src}
                alt={hero.alt}
                className="aspect-[4/3] w-full rounded-[0.625rem] object-cover"
              />
              {hero.credit && (
                <figcaption className="p-muted text-sm mt-2">
                  צילום{" "}
                  <a href={hero.credit.source} className="p-link">
                    {hero.credit.author}
                  </a>{" "}
                  ·{" "}
                  <a className="p-link" href="https://creativecommons.org/licenses/by-sa/4.0/">
                    CC BY-SA 4.0
                  </a>{" "}
                  · התאמת גודל
                </figcaption>
              )}
            </figure>
          )}
        </div>
      </section>

      <section className="p-wrap mt-10">
        <dl
          data-content-control="trekFacts"
          className="p-mist m-0 grid gap-x-6 gap-y-4 rounded-[0.625rem] p-6 sm:grid-cols-2 lg:grid-cols-5"
        >
          {facts.map(([k, v, field]) => (
            <div key={k} data-trek-field={field}>
              <dt className="p-muted text-[0.875rem]">{k}</dt>
              <dd className="m-0 mt-1 font-semibold">{field ? format(field, v) : v}</dd>
            </div>
          ))}
        </dl>
        <TrekComparePrompt slug={trek.slug} />
      </section>

      <section className="p-section">
        <div className="p-wrap grid gap-10 lg:grid-cols-2">
          <div className="p-read">
            <h2 className="p-h2" data-trek-field="fit">
              למי זה מתאים
            </h2>
            <p className="mt-4">{format("fit", trek.fit)}</p>
            <h3 className="p-h3 trek-fit-subheading" data-trek-field="notFor">
              למי פחות מתאים
            </h3>
            <p className="p-muted mt-2">{format("notFor", trek.notFor)}</p>
            <p className="mt-6">
              כל מסלול כאן הוא נקודת התחלה. את הלינות, הקצב והימים מסביב נבנה לפי הזמן והאנשים
              שנוסעים.
            </p>
            <div className="mt-5">
              <MatchLink />
            </div>
          </div>
          <div className="p-read">
            <h2 className="p-h2" data-trek-field="highlights">
              רגעים בולטים
            </h2>
            <ul className="p-aligned-list mt-4 space-y-3">
              {items("highlights", trek.highlights)}
            </ul>
            <Insight
              className="mt-6"
              data-trek-field="insight"
              text={format("insight", trek.surprise)}
            />
          </div>
        </div>
      </section>

      <section className="p-section p-mist">
        <div className="p-wrap grid gap-10 lg:grid-cols-2">
          <div className="p-read">
            <h2 className="p-h2" data-trek-field="preparation">
              מה דורש היערכות
            </h2>
            <ul className="p-aligned-list mt-4 space-y-3">{items("preparation", trek.details)}</ul>
          </div>
          <div className="p-read">
            <h2 className="p-h2" data-trek-field="combine">
              מה גמיש בתכנון
            </h2>
            <ul className="p-aligned-list mt-4 space-y-3">{items("combine", trek.combine)}</ul>
          </div>
        </div>
      </section>

      {photos.length > 1 && (
        <section className="p-section">
          <div className="p-wrap">
            <h2 className="p-h2">מהשביל</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {photos.slice(1).map((p) => (
                <figure data-editor-photo="gallery" key={p.src} className="m-0">
                  <img
                    src={p.src}
                    alt={p.alt}
                    loading="lazy"
                    className="aspect-[3/2] w-full rounded-[0.625rem] object-cover"
                  />
                  <figcaption className="p-muted mt-2 text-[0.9375rem]">{p.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="p-section p-mist">
        <div className="p-wrap">
          <h2 className="p-h2" data-trek-field="difference">
            איך הדרך יכולה להיראות
          </h2>
          <p className="p-muted mt-4 p-read">{format("difference", example.difference)}</p>
          <p className="p-notice mt-5">
            כך אפשר לחלק את הדרך. את התוכנית נבנה יחד לפי הקצב שלכם, הלינות והתנאים בשטח. הזמנים
            משוערים ואינם כוללים את כל העצירות או ימי השהייה בנפאל.
          </p>
          <Itinerary stages={example.stages} formats={doc?.stageFormats} />
          {example.extensions.length > 0 && (
            <section
              id="route-options"
              data-trek-field="extensions"
              aria-labelledby="route-options-title"
              className="mt-10 scroll-mt-24"
            >
              <h2 id="route-options-title" className="p-h2">
                עוד אפשרות לאורך הדרך
              </h2>
              {example.extensions.map((extension, i) => (
                <article className="p-card mt-5 p-6" key={extension.title}>
                  <h3 className="p-h3">
                    <FormattedText
                      text={extension.title}
                      runs={doc?.extensionFormats?.[i]?.["title"]}
                    />
                  </h3>
                  <div className="p-read mt-3 space-y-3">
                    <p>
                      <FormattedText
                        text={extension.description}
                        runs={doc?.extensionFormats?.[i]?.["description"]}
                      />
                    </p>
                    <p>
                      <FormattedText
                        text={extension.timing}
                        runs={doc?.extensionFormats?.[i]?.["timing"]}
                      />
                    </p>
                    {extension.stages && (
                      <ol className="list-decimal space-y-2 ps-6">
                        {formattedLines(
                          extension.stages.join("\n"),
                          doc?.extensionFormats?.[i]?.["stages"],
                        ).map((line, j) => (
                          <li key={j}>
                            <FormattedText {...line} />
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      </section>
      <section className="p-section">
        <div className="p-wrap grid gap-8 md:grid-cols-[1fr_1.6fr]">
          <h2 className="p-h2 sketch-range">שאלות על {trek.name}</h2>
          <FaqList items={faq} />
        </div>
        {sections && <LibrarySections sections={sections} />}
        {reading.length > 0 && (
          <aside className="p-wrap jr-trek-reading">
            <h2 className="p-h3">לקריאה לפני הטרק</h2>
            <div data-site-list="article" className="archive-grid archive-pair">
              {reading.map((a) => (
                <ArticleCard key={a.slug} article={a} />
              ))}
            </div>
          </aside>
        )}
      </section>

      <section className="p-section">
        <div className="p-wrap">
          <div className="p-band rounded-[0.625rem] p-8 md:p-12">
            <h2 className="p-h2">רוצים לבנות טיול סביב {trek.name}?</h2>
            <p className="p-muted mt-3">
              ספרו לי מה משך אתכם למסלול הזה ומתי תרצו לצאת. אחזור אליכם ונחשוב יחד איך לשלב אותו
              בטיול.
            </p>
            <div className="p-on-photo mt-7">
              <ContactCtas trek={trek.slug} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
