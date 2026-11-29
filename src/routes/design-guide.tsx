import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArticleCard, TrekCard } from "@/components/archive-cards";
import { ContactFields } from "@/components/contact-fields";
import { Breadcrumbs, MatchPrompt } from "@/components/content-navigation";
import { ArticleContents, RichParagraph } from "@/components/journal-article";
import { loadJournal } from "@/lib/journal/load";
import { Gallery, PageHero, QuickFacts } from "@/components/page";
import { ContactCtas } from "@/components/renewed/contact-ctas";
import { FaqList } from "@/components/renewed/faq";
import { HomeHero } from "@/components/renewed/home-hero";
import { Itinerary } from "@/components/renewed/itinerary";
import { articles, treks } from "@/lib/content";
import { galleries } from "@/lib/galleries";
import { examples, trekFaq } from "@/lib/treks/itineraries";
import { publishedExample } from "@/lib/treks/editor-content";
import { publishedHome } from "@/lib/home-content";
import guideCss from "../design-guide.css?url";

const topics = {
  foundations: "צבעים ומידות",
  stories: "כרטיסים ותמונות",
  trail: "ימי מסלול ושאלות",
  contact: "טפסים וכפתורים",
  home: "הפתיחה של דף הבית",
} as const;
type Topic = keyof typeof topics;
const trekSlug = "manaslu-circuit";
const trek = treks.find((entry) => entry.slug === trekSlug);
const photos = galleries[trekSlug] ?? [];
const photo = photos[0];
const reading = articles.find((entry) => entry.slug === "nepal-close-up");

export const Route = createFileRoute("/design-guide")({
  validateSearch: (search): { view?: Topic } =>
    typeof search["view"] === "string" && Object.hasOwn(topics, search["view"])
      ? { view: search["view"] as Topic }
      : {},
  loaderDeps: ({ search }) => ({ view: search.view }),
  loader: async ({ deps }) => {
    const defaults = examples[trekSlug];
    const journal = deps.view === "stories" && reading ? await loadJournal(reading.slug) : null;
    return {
      chapters: journal?.sections.slice(0, 2) ?? [],
      example:
        deps.view === "trail" && defaults ? await publishedExample(trekSlug, defaults) : null,
      home: deps.view === "home" ? await publishedHome() : null,
    };
  },
  head: () => ({
    meta: [{ title: "שפת העיצוב | השביל הזה" }, { name: "robots", content: "noindex, nofollow" }],
    links: [{ rel: "stylesheet", href: guideCss }],
  }),
  component: DesignGuide,
});

const colors = [
  ["ink", "דיו", "טקסט ראשי"],
  ["band", "כחול עמוק", "רקע כהה"],
  ["cta", "חמרה", "כפתורים וקישורים"],
  ["accent", "כתום", "הדגשה"],
  ["mist", "ערפל", "רקע לאזור תוכן"],
  ["paper", "נייר", "רקע העמוד"],
  ["muted", "אפור כחול", "טקסט משני"],
  ["card", "לבן", "כרטיסים"],
] as const;

function Foundations() {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setValues(
      Object.fromEntries(
        colors.map(([token]) => [token, style.getPropertyValue("--site-" + token).trim()]),
      ),
    );
  }, []);
  return (
    <>
      <section aria-labelledby="guide-colors">
        <h2 className="p-h2" id="guide-colors">
          צבעי האתר
        </h2>
        <ul className="guide-palette">
          {colors.map(([token, name, use]) => (
            <li key={token}>
              <span
                className="guide-swatch"
                style={{ backgroundColor: `var(--site-${token})` }}
                aria-hidden="true"
              />
              <div>
                <strong>{name}</strong>
                <span>{use}</span>
                <code dir="ltr">{values[token]}</code>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="guide-type">
        <h2 className="p-h2" id="guide-type">
          טיפוגרפיה ומרווחים
        </h2>
        <div className="guide-pair">
          <div className="guide-type p-card">
            <p className="p-kicker">Pompei Block FS</p>
            <p className="p-h1">מבט אל ההרים</p>
            <p className="p-h2">עמק מנסלו</p>
            <p className="p-h3">יום על השביל</p>
            <p className="p-lead">{photo?.caption}</p>
            <p>{trek?.teaser}</p>
          </div>
          <dl className="guide-space p-card">
            {(
              [
                ["gutter", "שולי העמוד"],
                ["gap", "בין רכיבים"],
                ["section", "בין אזורי תוכן"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>
                  <span style={{ inlineSize: `var(--site-${key})` }} />
                  <code dir="ltr">--site-{key}</code>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

function DesignGuide() {
  const { view = "foundations" } = Route.useSearch();
  const { example, home, chapters } = Route.useLoaderData();
  return (
    <div className="design-guide">
      <nav className="site-frame guide-return" aria-label="ניווט מערכת הניהול">
        <Link className="p-link" to="/admin">
          <span aria-hidden="true">→ </span>חזרה ללוח הניהול
        </Link>
      </nav>
      <PageHero
        kicker="מערכת הניהול"
        title="שפת העיצוב של השביל הזה"
        lead="בחרו נושא כדי לראות את הצבעים והמרווחים, לדפדף בין ימי מסלול או להתנסות בטופס הפנייה."
        image={photo?.src}
        imageAlt={photo?.alt}
      />
      <div className="site-frame">
        <nav className="guide-nav" aria-label="נושאים בשפת העיצוב">
          {Object.entries(topics).map(([key, name]) => (
            <Link
              key={key}
              to="/design-guide"
              search={key === "foundations" ? {} : { view: key as Topic }}
              resetScroll={false}
              activeOptions={{ exact: true, includeSearch: true }}
              aria-current={key === view ? "page" : undefined}
              data-selected={key === view}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="guide-content">
          {view === "foundations" && <Foundations />}
          {view === "stories" && (
            <>
              <section>
                <h2 className="p-h2">כרטיסי מסלולים ומאמרים</h2>
                <div className="archive-grid">
                  {trek && <TrekCard trek={trek} />}
                  {articles
                    .filter((a) => ["nepal-planning", "himalayas"].includes(a.slug))
                    .map((a) => (
                      <ArticleCard key={a.slug} article={a} />
                    ))}
                </div>
              </section>
              <section>
                <h2 className="p-h2">גלריה מהשביל</h2>
                <Gallery photos={photos} />
              </section>
              {reading && chapters.length > 0 && (
                <section className="journal">
                  <h2 className="p-h2">קריאה וניווט במאמר</h2>
                  <Breadcrumbs group="knowledge" slug={reading.slug} name={reading.title} />
                  <div className="jr-layout">
                    <ArticleContents chapters={chapters} />
                    <div className="jr-body">
                      {chapters.map((chapter) => {
                        const paragraph = chapter.blocks.find((block) => typeof block === "string");
                        return (
                          <section id={chapter.id} key={chapter.id}>
                            <h3>{chapter.title}</h3>
                            {typeof paragraph === "string" && <RichParagraph text={paragraph} />}
                          </section>
                        );
                      })}
                    </div>
                  </div>
                  <Link className="p-link" to="/knowledge/$slug" params={{ slug: reading.slug }}>
                    לכתבה המלאה
                  </Link>
                </section>
              )}
            </>
          )}
          {view === "trail" && trek && example && (
            <>
              <section>
                <h2 className="p-h2">סובב מנסלו, יום אחר יום</h2>
                <Itinerary stages={example.stages} />
              </section>
              <section>
                <h2 className="p-h2">שאלות על סובב מנסלו</h2>
                <FaqList items={trekFaq(trek.name, example, trek.fit, trek.combine)} />
              </section>
              <section>
                <h2 className="p-h2">נפאל במבט אחד</h2>
                <QuickFacts />
                <Link className="p-link" to="/treks/compare">
                  לבחירת מסלולים בטבלת ההשוואה
                </Link>
              </section>
            </>
          )}
          {view === "contact" && (
            <>
              <section>
                <h2 className="p-h2">הזמנה לתכנון טיול</h2>
                <ContactCtas />
                <MatchPrompt />
              </section>
              <section className="contact-form-panel">
                <h2 className="p-h2">טופס פנייה לדוגמה</h2>
                <p className="p-muted">אפשר להתנסות במילוי. הפרטים נשארים בדפדפן.</p>
                <form method="dialog" onSubmit={(event) => event.preventDefault()}>
                  <fieldset>
                    <ContactFields example />
                    <button type="reset" className="p-btn p-btn-ghost">
                      ניקוי השדות
                    </button>
                  </fieldset>
                </form>
              </section>
            </>
          )}
          {view === "home" && home && <HomeHero heading="h2" content={home} />}
        </div>
      </div>
    </div>
  );
}
