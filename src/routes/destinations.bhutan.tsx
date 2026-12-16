import { journalPhotos } from "@/lib/journal/photos";
import { Breadcrumbs } from "@/components/content-navigation";
import { breadcrumbData } from "@/lib/navigation-meta";
import { managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Card, PageHero, Section, WhatsappButton } from "@/components/page";

export const Route = createFileRoute("/destinations/bhutan")({
  component: BhutanPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "בהוטן | טיול בהימלאיה המזרחית | השביל הזה",
      "בהוטן מסקרנת אתכם? ספרו לי מה מושך אתכם אל המנזרים והעמקים של ההימלאיה המזרחית, ונבדוק יחד מה אפשר לתכנן.",
      "/destinations/bhutan",
      "website",
      journalPhotos.monastery.src,
      {
        title: "בהוטן — הימלאיה בקצב אחר",
        description: "מעניין אתכם לטייל בבהוטן? אשמח לשמוע מה אתם מדמיינים ולבדוק יחד מה אפשרי.",
      },
    ),
    scripts: [breadcrumbData("destinations", "bhutan", "בהוטן")],
  }),
});

function BhutanPage() {
  return (
    <>
      <Breadcrumbs group="destinations" slug="bhutan" name="בהוטן" />
      <PageHero
        kicker="בהוטן"
        title="הימלאיה בקצב אחר"
        lead="בהוטן היא מדינה קטנה בהימלאיה המזרחית, שקטה ומסודרת, עם נוכחות בודהיסטית חזקה ומספר מבקרים מוגבל. מי שמגיע לשם מחפש בדרך כלל משהו אחר ממי שהולך לטרק ארוך בנפאל."
        image={journalPhotos.monastery.src}
        imageAlt={journalPhotos.monastery.alt}
      />

      <Section title="למי זה יכול להתאים">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <p className="text-[0.9375rem] leading-relaxed text-ink/75">
              למי שרוצה הימלאיה בלי מאמץ פיזי גדול, עם נופים, מנזרים ותרבות — ובלי ימים ארוכים של
              עלייה בגובה.
            </p>
          </Card>
          <Card>
            <p className="text-[0.9375rem] leading-relaxed text-ink/75">
              למי שכבר היה בנפאל ורוצה לראות פנים אחרות של אותו אזור, או לשלב בין השתיים באותו מסע.
            </p>
          </Card>
        </div>
      </Section>

      <Section title="מה כבר אפשר לעשות">
        <Card>
          <p className="text-[0.9375rem] leading-relaxed text-ink/75">
            אני עדיין אוסף כאן את המידע על מסלולים, עונות ונהלי כניסה לבהוטן. אם יש מנזר או עמק
            שראיתם בתמונה ומאז אתם חולמים להגיע אליו, ספרו לי. נבדוק יחד מה כבר אפשר לתכנן ומה עוד
            צריך לברר.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <WhatsappButton
              className="bg-saffron px-5 py-3 text-center font-semibold text-parchment ring-0"
              label="כתבו לי על בהוטן"
              message="היי אוהד, בהוטן מסקרנת אותי. אפשר להתייעץ איתך על טיול לשם?"
            />
            <Link
              to="/nepal"
              className="rounded-control bg-parchment px-5 py-3 text-center text-[0.875rem] font-medium text-ink ring-1 ring-ink/10"
            >
              בינתיים — לגלות את נפאל
            </Link>
          </div>
        </Card>
      </Section>
    </>
  );
}
