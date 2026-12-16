import { managedMeta } from "@/lib/public-meta";
import { collectionData } from "@/lib/navigation-meta";
import { createFileRoute, Link } from "@tanstack/react-router";

import khopraMountain from "@/assets/gallery/khopra-danda.jpg";
import { Card, PageHero, Section } from "@/components/page";
import { publishedCatalog } from "@/lib/published-catalog";

export const Route = createFileRoute("/destinations/")({
  component: DestinationsPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "יעדים — נפאל, בהוטן וטיבט | השביל הזה",
      "נפאל, בהוטן וטיבט נמצאות באותו אזור של העולם ומציעות חוויות שונות מאוד. אפשר להתחיל מיעד, ואפשר להתחיל מסוג החוויה שמחפשים.",
      "/destinations",
      "website",
      khopraMountain,
      {
        title: "לאן השביל יכול לקחת אתכם?",
        description: "שלושה עולמות שונים באותו אזור של ההימלאיה — ודרך אחת למצוא את שלכם.",
      },
    ),
    scripts: [collectionData("destinations", publishedCatalog(match.context.cms).destinations)],
  }),
});

/** Country choice only: hero + country cards. The cards are the action. */
function DestinationsPage() {
  const { destinations } = publishedCatalog(Route.useRouteContext().cms);
  return (
    <>
      <PageHero
        illustration="map"
        kicker="יעדים"
        title="לאן השביל יכול לקחת אתכם?"
        lead="מה נשאר לכם בראש כשאתם מדמיינים את ההימלאיה? שביל בין כפרים בנפאל, מנזר על מצוק בבהוטן או אגם כחול בטיבט? אפשר להתחיל גם מתמונה אחת."
        image={khopraMountain}
        imageAlt="פסגת דהאולגירי כפי שהיא נראית מרכס קופרה דנדה"
      />

      <Section className="pb-10">
        <div data-site-list="destination" className="space-y-4">
          {destinations.map((d) => (
            <Card key={d.slug} className="overflow-hidden p-0">
              <div
                data-site-card="destination"
                data-site-key={d.slug}
                className="grid gap-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
              >
                {d.image && (
                  <img
                    src={d.image}
                    alt={d.imageAlt}
                    loading="lazy"
                    className="aspect-[16/9] w-full object-cover sm:aspect-[4/3] sm:h-full"
                  />
                )}
                <div className="flex flex-col justify-center p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-bold">{d.name}</h2>
                    {d.status === "opening" && (
                      <span className="rounded-full bg-mist/20 px-2.5 py-1 text-[0.6875rem] font-semibold text-ink/80">
                        בשלבי תכנון
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[0.8125rem] text-ink/80">{d.character}</p>
                  <p className="mt-3 text-[0.875rem] leading-relaxed text-ink/75">{d.blurb}</p>
                  <Link
                    to={d.to}
                    className="mt-4 inline-block text-[0.875rem] font-semibold text-saffron"
                  >
                    {d.cta} ←
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}
