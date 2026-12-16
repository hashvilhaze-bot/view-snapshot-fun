import { Link, useRouteContext } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { Breadcrumbs } from "./content-navigation";
import { FormattedText } from "./formatted-text";
import { LibrarySections } from "./library-sections";
import { PageHero } from "./page";
import { FaqList } from "./renewed/faq";
import { WhatsappIcon } from "./whatsapp-icon";
import { destinationGuides, type GuideSlug } from "@/lib/destination-guides";
import { destinationBySlug } from "@/lib/destinations";
import { whatsappHref } from "@/lib/leads";
import { publishedCatalog } from "@/lib/published-catalog";
import { destinationQuestions } from "@/lib/destination-meta";

export function DestinationGuide({ slug }: { slug: GuideSlug }) {
  const { cms, item } = useRouteContext({ from: "__root__" });
  const doc = item?.kind === "destination" ? item.doc : undefined;
  const { name, image, imageAlt } = destinationBySlug(slug);
  const guide = destinationGuides[slug];
  const sections = doc?.sections ?? guide.sections;
  const faq = destinationQuestions(slug, doc);
  const whatsapp = whatsappHref(guide.message);
  const article = publishedCatalog(cms).articles.find((a) => a.sourceSlug === "himalayas");

  return (
    <>
      <Breadcrumbs group="destinations" slug={slug} name={name} />
      <PageHero
        illustration="map"
        includeSections={false}
        title={guide.title}
        kicker={guide.kicker}
        lead={guide.lead}
        image={image}
        imageAlt={imageAlt}
        actions={
          <>
            <Link to="/contact" className="p-btn p-btn-primary">
              בואו נדבר על {name}
            </Link>
            {whatsapp && (
              <a
                className="p-link destination-whatsapp"
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsappIcon />
                כתבו לי בוואטסאפ
              </a>
            )}
          </>
        }
      />

      {sections.length > 0 && (
        <section className="site-frame p-section destination-layout">
          <div className="destination-places" data-country={slug}>
            <p className="p-kicker">רעיונות לדרך</p>
            <h2 className="p-h2">{guide.placesTitle}</h2>
            {article && (
              <Link
                className="p-link"
                to="/knowledge/$slug"
                params={{ slug: article.slug }}
                hash={guide.chapter}
              >
                <BookOpen aria-hidden="true" size={19} />
                {guide.chapterLabel}
              </Link>
            )}
          </div>
          <div className="destination-stops">
            <LibrarySections sections={sections} />
          </div>
        </section>
      )}

      {faq.length > 0 && (
        <section className="p-mist p-section">
          <div className="site-frame destination-layout">
            <div>
              <p className="p-kicker">לפני שיוצאים לדרך</p>
              <h2 className="p-h2">שאלות על טיול ל{name}</h2>
            </div>
            <FaqList
              items={faq.map((q) => ({
                question: q.question,
                answer: <FormattedText text={q.answer} runs={q.answerRich} />,
              }))}
            />
          </div>
        </section>
      )}

      <div className="site-frame p-section">
        <aside className="match-prompt destination-contact">
          <div>
            <h2 className="p-h3">נבדוק יחד מה אפשרי ב{name}?</h2>
            <p>{guide.prompt}</p>
          </div>
          <div className="match-prompt-actions">
            <Link to="/contact" className="p-btn p-btn-primary">
              לטופס הפנייה
            </Link>
            {whatsapp && (
              <a
                className="p-btn match-prompt-secondary"
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsappIcon />
                כתבו לי בוואטסאפ
              </a>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
