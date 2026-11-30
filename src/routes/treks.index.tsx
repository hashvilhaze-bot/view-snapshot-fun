import { createFileRoute, Link } from "@tanstack/react-router";

import valleyGolden from "@/assets/valley-golden.jpg";
import { Card, EffortBars, PageHero, Section } from "@/components/page";
import { publishedCatalog } from "@/lib/published-catalog";
import { collectionData } from "@/lib/navigation-meta";
import { managedMeta } from "@/lib/public-meta";
import { galleries } from "@/lib/galleries";

export const Route = createFileRoute("/treks/")({
  component: TreksPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      publishedCatalog(match.context.cms).treks.length === 9
        ? "תשעה טרקים בנפאל | השביל הזה"
        : "טרקים בנפאל | השביל הזה",
      publishedCatalog(match.context.cms).treks.length !== 9
        ? "משווים בין מסלולי הליכה בנפאל לפי החוויה, הגובה ומספר ימי ההליכה ומתכננים טיול אישי."
        : "מפון היל ועד אוורסט בייס קמפ. משווים בין תשעה מסלולים לפי החוויה, הגובה ומספר ימי ההליכה ומתכננים טיול אישי.",
      "/treks",
      "website",
      valleyGolden,
    ),
    scripts: [collectionData("treks", publishedCatalog(match.context.cms).treks)],
  }),
});

function TreksPage() {
  const { treks } = publishedCatalog(Route.useRouteContext().cms);
  return (
    <>
      <PageHero
        kicker="טרקים ומסלולים"
        title="יש יותר מדרך אחת לפגוש את ההימלאיה"
        lead="יש מי שרוצה ללכת גבוה ורחוק, ויש מי שמעדיף כמה ימים בהרים ואחריהם מרפסת מול האגם בפוקרה. ההבדל האמיתי הוא בגובה, במספר הימים ובאופי החוויה."
        image={valleyGolden}
        imageAlt="ענן זהוב מעל פסגה מושלגת בהימלאיה"
        size="xwide"
      />

      <Section size="xwide" className="!pt-6 !pb-2">
        <div className="rounded-2xl border-e-4 border-saffron bg-parchment/70 px-5 py-4">
          <p className="text-[0.9375rem] leading-relaxed text-ink/80">
            כאן אפשר לבחור נקודת מוצא לטיול. אפשר להוסיף לילה בכפר, להקדיש יום לתצפית או לשלב כמה
            ימים לצד האגם בפוקרה. את הדרך נבנה יחד לפי מי שנוסע.
          </p>
          <p className="mt-3">
            <Link to="/treks/compare" className="text-[0.84375rem] font-semibold text-saffron">
              להשוות בין מסלולים זה לצד זה ←
            </Link>
          </p>
        </div>
      </Section>

      <Section
        size="xwide"
        title={treks.length === 9 ? "תשעה טרקים בנפאל" : "טרקים בנפאל"}
        className="!pt-4 !pb-4"
      >
        <div data-site-list="trek" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {treks.map((t) => {
            const photo = galleries[t.sourceSlug]?.[0];
            return (
              <Link
                key={t.slug}
                data-site-card="trek"
                data-site-key={t.sourceSlug}
                to="/treks/$slug"
                params={{ slug: t.slug }}
                className="group block"
              >
                <Card className="flex h-full flex-col overflow-hidden !p-0 transition-colors group-hover:border-saffron/40">
                  {photo && (
                    <div className="relative">
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        loading="lazy"
                        width={1200}
                        height={800}
                        className="aspect-[16/10] w-full object-cover"
                      />
                      <span className="absolute top-3 end-3 rounded-full bg-parchment/90 px-2.5 py-1 text-[0.6875rem] font-semibold text-saffron">
                        {t.effortLabel}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="p-h3 mb-3">{t.name}</h3>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.78125rem] text-ink/70">
                      {t.days && (
                        <div>
                          <dt className="text-ink/80">משך</dt>
                          <dd className="font-medium">{t.days}</dd>
                        </div>
                      )}
                      {t.altitude && (
                        <div>
                          <dt className="text-ink/80">גובה</dt>
                          <dd className="font-medium">{t.altitude}</dd>
                        </div>
                      )}
                      {t.totalDaysMin && (
                        <div>
                          <dt className="text-ink/80">ימים בנפאל</dt>
                          <dd className="font-medium">מ־{t.totalDaysMin} ומעלה</dd>
                        </div>
                      )}
                      {(t.effort || t.effortLabel) && (
                        <div>
                          <dt className="text-ink/80">מאמץ</dt>
                          <dd className="pt-1.5">
                            {t.effort ? <EffortBars level={t.effort} /> : t.effortLabel}
                          </dd>
                        </div>
                      )}
                    </dl>
                    {t.fit && (
                      <p className="mt-2.5 mb-3 text-[0.84375rem] leading-relaxed text-ink/70">
                        <span className="text-ink/80">למי מתאים: </span>
                        {t.fit}
                      </p>
                    )}
                    <span className="mt-auto inline-block self-start rounded-xl bg-parchment px-4 py-2 text-[0.8125rem] font-semibold text-saffron ring-1 ring-ink/10 group-hover:bg-saffron group-hover:text-parchment">
                      פרטים
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </Section>

      <Section size="xwide" className="!pt-2 !pb-10">
        <Card>
          <p className="text-[0.9375rem] leading-relaxed text-ink/75">
            לא בטוחים מה מתאים לכם? כמה שאלות קצרות, ואחריהן כמה כיוונים עם הסבר.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <Link
              to="/match"
              className="rounded-xl bg-saffron px-5 py-3 text-center text-[0.875rem] font-semibold text-parchment"
            >
              בואו נמצא את השביל שלכם
            </Link>
            <Link
              to="/treks/compare"
              className="rounded-xl bg-parchment px-5 py-3 text-center text-[0.875rem] font-medium text-ink ring-1 ring-ink/10"
            >
              להשוות בין מסלולים
            </Link>
          </div>
        </Card>
      </Section>
    </>
  );
}
