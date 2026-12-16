import { managedMeta } from "@/lib/public-meta";
import { createFileRoute } from "@tanstack/react-router";

import kathmanduDusk from "@/assets/kathmandu-dusk.jpg";
import { ohadPortrait } from "@/lib/ohad-portrait";
import { Accordion, PageHero, Section } from "@/components/page";
import { MatchPrompt } from "@/components/content-navigation";
import { faqSchema } from "@/lib/treks/itineraries";
import { structuredData } from "@/lib/navigation-meta";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "קצת עליי | אוהד הרץ | השביל הזה",
      "אני אוהד הרץ. כאן אספר לכם איך התאהבתי בנפאל ואיך נתכנן יחד את הטיול שלכם, מבחירת המסלול ועד ההכנה לדרך.",
      "/about",
      "website",
      kathmanduDusk,
      {
        title: "קצת עליי | אוהד הרץ | השביל הזה",
        description: "אני אוהד הרץ. כאן אספר לכם איך התאהבתי בנפאל ואיך נתכנן יחד את הטיול שלכם.",
      },
    ),
    scripts: [structuredData(faqSchema(aboutFaq))],
  }),
});

const aboutFaq = [
  {
    question: "האם תוכל לעזור לי לתכנן טיול לנפאל גם בלי מסלול מוכן?",
    answer:
      "כן. אפשר להתחיל גם מחלום אחד, כמו לראות את האוורסט או לישון בכפר קטן בהרים. ספרו לי מי נוסע וכמה זמן יש לכם, ונבחר יחד מה לשלב בדרך.",
  },
  {
    question: "איך בוחרים טרק שמתאים לי?",
    answer:
      "נדבר על הניסיון שלכם בהליכה, על הקצב שנוח לכם ועל מה תרצו לראות. נשווה בין כמה מסלולים ואסביר מה המשמעות של כל בחירה מבחינת ימי הליכה, גובה ולינה.",
  },
  {
    question: "אפשר לשלב טרק עם כמה ימים רגועים בנפאל?",
    answer:
      "כן. אפשר לשלב את ימי ההליכה עם שהייה בכפרים, ביקור בקטמנדו או מנוחה בפוקרה. בונים את סדר הימים סביב מה שמעניין אתכם ומשאירים זמן להגעה ולהתאקלמות.",
  },
  {
    question: "מי מטפל בלינה, בתחבורה ובהזמנות?",
    answer:
      "אני עובד עם ספק מקומי בנפאל. בשיחה נחליט יחד מה תרצו לתאם מראש ומה תעדיפו להשאיר פתוח.",
  },
  {
    question: "למי פונים אם צריך לשנות תוכנית במהלך הטיול?",
    answer: "אפשר לפנות אליי. נבדוק יחד מה אפשר לשנות בהתאם למקום שבו אתם נמצאים ולזמן שנותר לכם.",
  },
];

function AboutPage() {
  return (
    <>
      <PageHero
        kicker="קצת עליי"
        title="נעים להכיר, אני אוהד"
        lead="הסיפור שלי בהימלאיה התחיל בנפאל. מסקרן אותי לשמוע מה הביא אתכם לכאן."
        image={kathmanduDusk}
        imageAlt="להקת יונים ברחבה מול המקדשים האדומים של כיכר דורבאר בקטמנדו"
      />

      <Section title="השביל הזה" className="py-6 sm:py-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:gap-7">
          <img
            {...ohadPortrait}
            sizes="(min-width: 768px) 288px, (min-width: 640px) 256px, 100vw"
            loading="lazy"
            className="aspect-[3/2] h-auto w-full shrink-0 self-start rounded-2xl object-cover sm:aspect-[4/5] sm:w-64 md:w-72"
          />
          <div className="space-y-3 text-[0.9375rem] leading-relaxed text-ink/75 sm:pt-1">
            <p>
              אני אוהד הרץ, מרמות מנשה. אחרי הצבא יצאתי לטיול הגדול. תכננתי לראות כמעט את כל המזרח,
              אבל אז הגעתי להודו ולנפאל ונשארתי שם הרבה יותר ממה שתכננתי.
            </p>
            <p>
              בנפאל התאהבתי בנופים, בתרבות ובאנשים. מאז היא נשארה לי בלב. היום אחד הדברים שאני הכי
              אוהב הוא לשבת עם מי שחולמים להגיע לשם ולשמוע איך הם מדמיינים את הטיול שלהם.
            </p>
            <p>
              אולי אתם כבר יודעים בדיוק לאיזה הר תרצו להגיע. ואולי שמרתם תמונה של כפר שאפילו את שמו
              אתם לא מכירים. שלחו לי אותה. משם נתחיל לתכנן יחד, ואשאר איתכם בקשר גם כשתהיו בנפאל.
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
