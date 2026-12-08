import { FormattedText } from "@/components/formatted-text";
import { Breadcrumbs } from "@/components/content-navigation";
import { breadcrumbData, structuredData } from "@/lib/navigation-meta";
import { PUBLIC_ORIGIN, managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Card, Gallery, Insight, PageHero, Section } from "@/components/page";
import { findCatalogItem } from "@/lib/catalog";
import { experiences } from "@/lib/content";
import { LibrarySections } from "@/components/library-sections";
import { galleries } from "@/lib/galleries";
import { FaqList } from "@/components/renewed/faq";
import { WhatsappIcon } from "@/components/whatsapp-icon";
import { whatsappHref } from "@/lib/leads";
import { experienceGuide } from "@/lib/experience-guides";
import { faqSchema } from "@/lib/treks/itineraries";
import { heroPhotos } from "@/lib/home-hero-photos";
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
        faq: (doc.presentation?.faq ?? []).filter((q) => q.question.trim() && q.answer.trim()),
        sections: doc.sections,
        originalSlug: source?.split("/").pop() ?? params.slug,
      };
    }
    const item = experiences.find((e) => e.slug === params.slug);
    if (!item) throw notFound();
    const guide = experienceGuide(item.slug);
    return {
      item,
      sections: guide?.sections ?? [],
      faq: guide?.faq ?? [],
      originalSlug: item.slug,
    };
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) {
      return { meta: [{ title: "לא נמצא" }, { name: "robots", content: "noindex" }] };
    }
    const { item, faq, originalSlug } = loaderData;
    return {
      ...managedMeta(
        match.context.cms,
        item.name + " | " + item.kicker + " | השביל הזה",
        item.intro,
        "/experiences/" + item.slug,
        "article",
        galleries[originalSlug]?.[0]?.src,
      ),
      scripts: [
        breadcrumbData("experiences", item.slug, item.name),
        ...(faq.length ? [structuredData(faqSchema(faq))] : []),
        structuredData({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: item.name,
          description: item.intro,
          inLanguage: "he",
          mainEntityOfPage: PUBLIC_ORIGIN + "/experiences/" + item.slug,
          image: galleries[originalSlug]?.[0]?.src
            ? new URL(galleries[originalSlug]![0]!.src, PUBLIC_ORIGIN).href
            : undefined,
        }),
      ],
    };
  },
  component: ExperiencePage,
});

function ExperiencePage() {
  const formats = Route.useRouteContext().item?.doc.fieldFormats;
  const { item, sections, originalSlug, faq } = Route.useLoaderData();
  const guide = experienceGuide(originalSlug);
  const messageLink = whatsappHref(
    "היי אוהד, קראתי באתר על " + item.name + " ואשמח לשלב את החוויה בטיול לנפאל.",
  );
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
        imageCaption={photos[0]?.src.startsWith("/travel-images/") ? photos[0].caption : undefined}
      />

      {sections[0] && <LibrarySections sections={[sections[0]]} />}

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

      <Section>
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

      <LibrarySections sections={sections.slice(1)} />
      <Section title="איך לשלב בטיול">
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

      {faq.length > 0 && (
        <Section title={"שאלות ותשובות על " + item.name}>
          <FaqList
            items={faq.map((q) => ({
              question: q.question,
              answer: <FormattedText text={q.answer} runs={q.answerRich} />,
            }))}
          />
        </Section>
      )}
      <Section>
        <aside className="match-prompt">
          <img className="match-prompt-scenery" src={heroPhotos[2].src} alt="" loading="lazy" />
          <div>
            <h2 className="p-h3">{guide?.invitation ?? "איך תרצו לשלב את החוויה בטיול?"}</h2>
            <p>
              {guide?.invitationText ??
                "ספרו לנו מי נוסע ומה מעניין אתכם, ונבדוק יחד איך לשלב את החוויה בדרך."}
            </p>
          </div>
          <div className="match-prompt-actions">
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
              className="p-btn p-btn-primary"
            >
              לתכנון הטיול עם אוהד
            </Link>
            {messageLink && (
              <a
                href={messageLink}
                className="p-btn match-prompt-secondary"
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsappIcon /> לכתוב לאוהד
              </a>
            )}
            <Link to="/match" className="experience-match-link">
              לשאלון ההכוונה
            </Link>
          </div>
        </aside>
      </Section>
    </>
  );
}
