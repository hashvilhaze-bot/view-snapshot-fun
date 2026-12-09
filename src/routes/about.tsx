import { managedMeta } from "@/lib/public-meta";
import { createFileRoute } from "@tanstack/react-router";

import bedNathRegmi from "@/assets/bed-nath-regmi.jpg";
import kathmanduDusk from "@/assets/kathmandu-dusk.jpg";
import ohadPortraitAsset from "@/assets/ohad-coffee-portrait.jpg.asset.json";
import ohadWideAsset from "@/assets/ohad-coffee-wide.jpg.asset.json";
import shalomTeam from "@/assets/shalom-team.jpg";
import { Accordion, PageHero, Section } from "@/components/page";
import { MatchPrompt } from "@/components/content-navigation";
import { faqSchema } from "@/lib/treks/itineraries";
import { structuredData } from "@/lib/navigation-meta";
import { galleries } from "@/lib/galleries";
import { NEPAL_PARTNER_NAME, NEPAL_PARTNER_ROLE } from "@/lib/leads";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "מי אנחנו — השביל הזה",
      "היכרות אישית ותכנון בעברית עם אוהד, וניסיון מקומי עמוק בנפאל עם סוכנות שלום מקטמנדו — מעטפת אחת מהשיחה הראשונה ועד החזרה הביתה.",
      "/about",
      "website",
      kathmanduDusk,
      {
        title: "מי אנחנו — השביל הזה",
        description: "האנשים, הניסיון המקומי והליווי שנמשך לאורך כל הטיול.",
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
    answer:
      "אחרי שמאשרים את המסלול, אוהד והצוות בנפאל מתאמים את השירותים שסיכמתם עליהם ועוברים איתכם על הפרטים לפני היציאה.",
  },
  {
    question: "למי פונים אם צריך לשנות תוכנית במהלך הטיול?",
    answer:
      "אפשר לפנות לאוהד או לצוות המקומי בנפאל. הצוות מכיר את המסלול שתכננתם, בודק מה אפשרי בשטח ועוזר לתאם את השינוי עד החזרה הביתה.",
  },
];

function AboutPage() {
  const village = galleries["villages"]?.[0];
  const trail = galleries["manaslu-circuit"]?.[1];
  const river = galleries["rafting"]?.[0];

  return (
    <>
      <PageHero
        kicker="מי אנחנו"
        title="מעטפת אחת, מהרעיון הראשון ועד החזרה הביתה"
        lead="היכרות אישית ותכנון בעברית כאן, וניסיון מקומי עמוק בנפאל. מבחינתכם זו כתובת אחת ותהליך אחד."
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
            <p className="font-semibold text-ink">אתם נהנים מהדרך, ואנחנו דואגים לפרטים.</p>
          </div>
        </div>
      </Section>

      {/* SHALOM — the local capability, in depth */}
      <section className="p-band p-section">
        <div className="site-frame">
          <p className="p-kicker">השותף בנפאל</p>
          <h2 className="p-h2 mt-2">סוכנות שלום — הניסיון המקומי שמאחורי הטיול</h2>
          <div className="mt-4 flex flex-col gap-4 sm:mt-5 sm:flex-row sm:gap-7">
            <div className="shrink-0 sm:w-56 md:w-64">
              <img
                src={bedNathRegmi}
                alt={`${NEPAL_PARTNER_NAME} בבסיס אנפורנה`}
                loading="lazy"
                className="aspect-[4/5] w-40 rounded-2xl object-cover object-top ring-1 ring-parchment/20 sm:w-full"
              />
              <p className="mt-2.5 text-[0.875rem] leading-relaxed text-parchment/75">
                <span className="font-semibold text-parchment">{NEPAL_PARTNER_NAME}</span>
                <br />
                {NEPAL_PARTNER_ROLE} — איש הקשר הקבוע שלכם בצד הנפאלי.
              </p>
            </div>
            <div className="space-y-2.5 text-[0.875rem] leading-relaxed text-parchment/80 sm:space-y-3 sm:text-[0.90625rem]">
              <p>
                ההפעלה בשטח נעשית עם Shalom Rafting Treks &amp; Expedition — סוכנות מקומית רשומה
                מתאמל שבקטמנדו, שפועלת מ־2010 ומתמחה בטרקים, במסעות נהר ובטיולי תרבות וטבע בנפאל.
                איש הקשר שם הוא {NEPAL_PARTNER_NAME}, {NEPAL_PARTNER_ROLE}.
              </p>
              <p>
                מה זה אומר בפועל: מדריכים מוסמכים שגדלו באזורים שאליהם הולכים ומכירים את הכפרים, את
                בתי התה ואת מצב השבילים; פורטרים מבוטחים; היתרים מסודרים לאזורים המוגבלים; ואיש קשר
                בקטמנדו שזמין לאורך הטיול. כשמשהו משתנה — מזג אוויר, טיסה פנימית, קצב שלא מתאים — יש
                מי שמסדר את זה בשטח, ולא רק ממליץ מהמשרד.
              </p>
              <p>
                הסוכנות חברה באיגוד סוכנויות הטרקים של נפאל (TAAN), מספר רישום 69334/066/067, ועובדת
                עם מטיילים מישראל וממדינות נוספות. סוכנות שלום היא השותף המקצועי בשטח — אבל הקשר
                איתכם, התכנון וההצעות מנוהלים על ידי "השביל הזה".
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-2 sm:mt-7 sm:grid-cols-[3fr_2fr] sm:gap-2.5">
            <figure>
              <img
                src={shalomTeam}
                alt="צוות סוכנות שלום במשרד בתאמל, קטמנדו"
                loading="lazy"
                width={1600}
                height={1069}
                className="aspect-[3/2] h-full w-full rounded-2xl object-cover"
              />
              <figcaption className="mt-1.5 px-1 text-[0.75rem] text-parchment/65">
                הצוות של סוכנות שלום במשרד בתאמל, קטמנדו
              </figcaption>
            </figure>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-1">
              {[village, trail, river].map(
                (p) =>
                  p && (
                    <img
                      key={p.src}
                      src={p.src}
                      alt={p.alt}
                      loading="lazy"
                      width={1200}
                      height={800}
                      className="aspect-[4/3] w-full rounded-xl object-cover sm:aspect-auto sm:h-full"
                    />
                  ),
              )}
            </div>
          </div>
        </div>
      </section>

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
