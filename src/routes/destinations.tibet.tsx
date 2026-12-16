import { Breadcrumbs } from "@/components/content-navigation";
import { breadcrumbData } from "@/lib/navigation-meta";
import { managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link } from "@tanstack/react-router";

import { Card, PageHero, Section, WhatsappButton } from "@/components/page";
import tibetImg from "@/assets/destinations/tibet.jpg";

export const Route = createFileRoute("/destinations/tibet")({
  component: TibetPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "טיבט | טיול ברמה הטיבטית | השביל הזה",
      "מנזרים, רמה פתוחה וההימלאיה באופק. אם אתם חולמים לטייל בטיבט, אשמח לשמוע מה מסקרן אתכם ולבדוק יחד מה אפשרי.",
      "/destinations/tibet",
      "website",
      tibetImg,
      {
        title: "טיבט — גובה, מרחב ואופק רחוק",
        description: "אשמח לשמוע מה מושך אתכם לטיבט ולבדוק יחד מה אפשרי.",
      },
    ),
    scripts: [breadcrumbData("destinations", "tibet", "טיבט")],
  }),
});

function TibetPage() {
  return (
    <>
      <Breadcrumbs group="destinations" slug="tibet" name="טיבט" />
      <PageHero
        kicker="טיבט"
        title="גובה, מרחב ואופק רחוק"
        lead="טיבט היא בעיקר רמה גבוהה ופתוחה: מרחקים גדולים, אור חד, מנזרים ואזורים שהתכנון אליהם שונה לגמרי מטרק בנפאל. זו נסיעה שדורשת היערכות, ובדיוק בגלל זה שווה לתכנן אותה עם מי שמכיר."
        image={tibetImg}
        imageAlt="אגם יַמְדְרוֹק מתפתל בין מדרונות חומים ברמה הטיבטית תחת עננים לבנים"
      />

      <Section title="למי זה יכול להתאים">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <p className="text-[0.9375rem] leading-relaxed text-ink/75">
              למי שנמשך למרחבים ריקים יותר מלשבילים ירוקים, ומוכן לטיול שבו הגובה מורגש כמעט כל
              הזמן.
            </p>
          </Card>
          <Card>
            <p className="text-[0.9375rem] leading-relaxed text-ink/75">
              למי שרוצה לשלב את טיבט עם נפאל למסע אחד, ולראות את אותו רכס משני צדדים.
            </p>
          </Card>
        </div>
      </Section>

      <Section title="מה כבר אפשר לעשות">
        <Card>
          <p className="text-[0.9375rem] leading-relaxed text-ink/75">
            אני עדיין בודק את פרטי המסלולים, העונות וההיתרים לטיבט. אם אתם חושבים לשלב אותה בטיול
            שלכם, ספרו לי מתי תרצו לצאת וכמה זמן יש לכם. נבדוק יחד מה כבר ידוע ומה עוד צריך לברר.
          </p>
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <WhatsappButton
              className="bg-saffron px-5 py-3 text-center font-semibold text-parchment ring-0"
              label="כתבו לי על טיבט"
              message="היי אוהד, טיבט מסקרנת אותי. אפשר להתייעץ איתך על טיול לשם?"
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
