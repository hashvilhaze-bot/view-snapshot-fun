import { managedMeta } from "@/lib/public-meta";
import { createFileRoute } from "@tanstack/react-router";

import kathmanduDusk from "@/assets/kathmandu-dusk.jpg";
import ohadPortraitAsset from "@/assets/ohad-coffee-portrait.jpg.asset.json";
import ohadWideAsset from "@/assets/ohad-coffee-wide.jpg.asset.json";
import { Accordion, PageHero, Section } from "@/components/page";
import { MatchPrompt } from "@/components/content-navigation";
import { faqSchema } from "@/lib/treks/itineraries";
import { structuredData } from "@/lib/navigation-meta";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "מי אנחנו — השביל הזה",
      "הכירו את אוהד הרץ וגלו איך מתכננים יחד טיול אישי בנפאל, מהבחירה בין המסלולים ועד ההכנה לדרך.",
      "/about",
      "website",
      kathmanduDusk,
      {
        title: "מי אנחנו — השביל הזה",
        description: "הכירו את אוהד הרץ ואת הדרך שבה מתכננים יחד טיול אישי לנפאל.",
      },
    ),
    scripts: [structuredData(faqSchema(aboutFaq))],
  }),
});

const aboutFaq = [
  {
    question: "האם אתם עוזרים לי לתכנן טיול לנפאל?",
    answer:
      "כן. בשיחה עם אוהד מספרים מי נוסע, כמה זמן עומד לרשותכם ומה מושך אתכם בנפאל. משם בוחרים יחד אילו מקומות וחוויות לשלב בדרך.",
  },
  {
    question: "איך בוחרים טרק שמתאים לי?",
    answer:
      "נדבר על הניסיון שלכם בהליכה, על הקצב שנוח לכם ועל מה תרצו לראות. נשווה בין כמה מסלולים ונסביר מה המשמעות של כל בחירה מבחינת ימי הליכה, גובה ולינה.",
  },
  {
    question: "אפשר לשלב טרק עם כמה ימים רגועים בנפאל?",
    answer:
      "כן. אפשר לשלב את ימי ההליכה עם שהייה בכפרים, ביקור בקטמנדו או מנוחה בפוקרה. בונים את סדר הימים סביב מה שמעניין אתכם ומשאירים זמן להגעה ולהתאקלמות.",
  },
  {
    question: "מי מטפל בלינה, בתחבורה ובהזמנות?",
    answer: "בשיחה עם אוהד אפשר לברר מה תרצו לתאם מראש ומה תעדיפו להשאיר פתוח.",
  },
  {
    question: "למי פונים אם צריך לשנות תוכנית במהלך הטיול?",
    answer: "אפשר לדבר עם אוהד ולבדוק יחד מה מתאים ומה אפשרי באותו שלב של הטיול.",
  },
];

function AboutPage() {
  return (
    <>
      <PageHero
        kicker="מי אנחנו"
        title="נעים להכיר, אני אוהד"
        lead="כדי לתכנן את הטיול שלכם בנפאל, אני מתחיל בשיחה על מה שמעניין אתכם ואיך אתם אוהבים לטייל."
        image={kathmanduDusk}
        imageAlt="להקת יונים ברחבה מול המקדשים האדומים של כיכר דורבאר בקטמנדו"
      />

      <Section title="השביל הזה" className="py-6 sm:py-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:gap-7">
          <picture className="w-full shrink-0 sm:w-64 md:w-72">
            <source media="(min-width: 640px)" srcSet={ohadPortraitAsset.url} />
            <img
              src={ohadWideAsset.url}
              alt="אוהד הרץ מחזיק כוס אדומה בהפסקה בין העצים"
              loading="lazy"
              className="aspect-[3/2] w-full rounded-2xl object-cover sm:aspect-[4/5]"
            />
          </picture>
          <div className="space-y-3 text-[0.9375rem] leading-relaxed text-ink/75 sm:pt-1">
            <p>
              אני אוהד, מרמות מנשה. אחרי הצבא יצאתי כמו כולנו לטיול הגדול במזרח — בתכניות היו כל
              מדינות המזרח, אלא שהתגלגלתי להודו ולנפאל, ושם נשארתי הרבה יותר ממה שתכננתי.
            </p>
            <p>
              בנפאל התאהבתי — בנופים, בתרבות ובאנשים. מאז נפאל בליבי. ועכשיו אני מצליח סוף סוף לשלב
              את האהבה שלי לטיולים ולתרבות עם המדינה שאני כל כך אוהב. מקווה ממש שאצליח להעביר לכם
              קצת ממה שיש למדינה הזו ולאזור הזה לתת.
            </p>
            <p>
              אני לא מוכר מסלולים מהמדף. כל טיול נבנה בשיחה, כי מה שמתאים לאחד לא מתאים לאחר — ולכן
              חשוב שיהיה לכם עם מי לדבר גם לפני, וגם כשאתם שם.
            </p>
            <p className="font-semibold text-ink">
              בנפאל אני עובד עם ספק מקומי שאני מכיר וסומך עליו.
            </p>
          </div>
        </div>
      </Section>

      <Section title="שאלות על תכנון טיול לנפאל" className="py-6 sm:py-7">
        <Accordion
          items={aboutFaq.map(({ question, answer }) => ({
            title: question,
            content: <p>{answer}</p>,
          }))}
        />
      </Section>

      <Section className="!pt-2 !pb-12">
        <MatchPrompt />
      </Section>
    </>
  );
}
