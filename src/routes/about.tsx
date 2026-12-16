import { managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link } from "@tanstack/react-router";

import { ArrowLeft, Landmark, MapPin, Mountain, Waves } from "lucide-react";
import { galleries } from "@/lib/galleries";
import { heroPhotos } from "@/lib/home-hero-photos";
import { publishedCatalog } from "@/lib/published-catalog";
import { whatsappHref } from "@/lib/leads";
import { WhatsappIcon } from "@/components/whatsapp-icon";
import { ohadPortrait } from "@/lib/ohad-portrait";
import { PageHero } from "@/components/page";
import { FaqList } from "@/components/renewed/faq";
import { faqSchema } from "@/lib/treks/itineraries";
import { structuredData } from "@/lib/navigation-meta";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "קצת עליי | אוהד הרץ | השביל הזה",
      "אני אוהד הרץ מרמות מנשה. כאן אספר לכם איך התאהבתי בנפאל ואיך נתכנן יחד טיול אישי בהימלאיה, מהשיחה הראשונה ועד החזרה הביתה.",
      "/about",
      "website",
      ohadPortrait.src,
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
    question: "אפשר לפנות אליך גם אם עוד לא בחרתי מסלול?",
    answer:
      "כן. אפשר להתחיל גם מחלום אחד, כמו לראות את האוורסט או לישון בכפר קטן בהרים. ספרו לי מי נוסע וכמה זמן יש לכם, ונבחר יחד מה לשלב בדרך.",
  },
  {
    question: "איך בוחרים טרק שמתאים לי?",
    answer:
      "נדבר על הניסיון שלכם בהליכה, על הקצב שנוח לכם ועל מה תרצו לראות. נשווה בין כמה מסלולים ואסביר מה המשמעות של כל בחירה מבחינת ימי הליכה, גובה ולינה.",
  },
  {
    question: "מה מקבלים ממך לפני הנסיעה?",
    answer:
      "אכין לכם תוכנית לפי ימים בעברית. נעבור יחד על המסלול, על הציוד שתצטרכו ועל כל מה שתרצו לשאול לפני היציאה.",
  },
  {
    question: "אפשר לשלב טרק עם כמה ימים רגועים בנפאל?",
    answer:
      "כן. אפשר לשלב את ימי ההליכה עם שהייה בכפרים, ביקור בקטמנדו או מנוחה בפוקרה. בונים את סדר הימים סביב מה שמעניין אתכם ומשאירים זמן להגעה ולהתאקלמות.",
  },
  {
    question: "מי מטפל בלינה, בתחבורה ובהזמנות?",
    answer:
      "בנפאל אני עובד עם ספק מקומי שאני מכיר וסומך עליו. כשנתכנן את הטיול נסכם אילו הזמנות תרצו שאבדוק מולו ומה תעדיפו להשאיר פתוח.",
  },
  {
    question: "למי פונים אם צריך לשנות תוכנית במהלך הטיול?",
    answer:
      "אני נשאר איתכם בקשר עד שתחזרו הביתה. אפשר לפנות אליי ולבדוק מה אפשר לשנות בהתאם למקום שבו אתם נמצאים ולזמן שנותר לכם.",
  },
];

const firstWords =
  "אם יש לכם בטלפון תמונה של מקום בהימלאיה ואתם חושבים ״יום אחד אגיע לשם״, אשמח שתשלחו לי אותה. לפעמים ככה מתחיל טיול שלם.";

const invitations = [
  {
    id: "trail",
    icon: Mountain,
    label: "על השביל",
    title: "לצאת לדרך לפני הזריחה",
    text: "כדי לראות את הזריחה מפון היל יוצאים עוד בחושך. אם זה הבוקר שלכם, בואו נחשוב כמה ימים תרצו ללכת בין הכפרים ואיפה כדאי לעצור ללילה.",
    photo: galleries["poon-hill"]![1]!,
    slug: "poon-hill",
    link: "למסלול פון היל",
  },
  {
    id: "town",
    icon: Landmark,
    label: "בסמטאות",
    title: "להכיר את פטאן דרך הרחובות שלה",
    text: "אם אתם אוהבים ללכת לאיבוד בסמטאות, הייתי משאיר לכם בוקר בפטאן. אפשר להתחיל בכיכר דורבאר, להמשיך בין חצרות ובתי מלאכה ולעצור לתה כשמתחשק.",
    photo: galleries["kathmandu"]![1]!,
    slug: "kathmandu",
    link: "לטיול בעמק קטמנדו",
  },
  {
    id: "lake",
    icon: Waves,
    label: "ליד האגם",
    title: "להשאיר בוקר פנוי בפוקרה",
    text: "אם אחרי כמה ימי הליכה מתחשק לכם להתעורר בלי שעון, נשאיר לזה זמן. אפשר לשוט באגם פווה, לטייל לאורך הגדה או פשוט לשבת עם קפה ולהסתכל על הסירות.",
    photo: galleries["pokhara"]![1]!,
    slug: "pokhara",
    link: "להיכרות עם פוקרה",
  },
];

function Portrait() {
  const peak = galleries["manaslu-circuit"]![0]!;
  return (
    <div className="about-photos">
      <div className="about-portrait p-photo-frame">
        <img
          {...ohadPortrait}
          data-editor-photo="cover"
          sizes="(min-width: 768px) 39vw, 78vw"
          fetchPriority="high"
        />
      </div>
      <figure className="about-print">
        <img src={peak.src} width={640} height={430} alt={peak.alt} decoding="async" />
        <figcaption>
          <MapPin aria-hidden="true" />
          {peak.caption}
        </figcaption>
      </figure>
    </div>
  );
}

function FirstConversation() {
  const { cms } = Route.useRouteContext();
  const { treks, experiences } = publishedCatalog(cms);
  return (
    <section className="site-frame p-section" aria-labelledby="about-day">
      <div className="about-day">
        <p className="p-kicker">טעימה מהשיחה הראשונה</p>
        <h2 className="p-h2" id="about-day">
          איך נראה יום טוב בטיול שלכם?
        </h2>
        <p className="p-muted">בחרו איפה הייתם רוצים לבלות את היום ואציע לכם רעיון לטיול בנפאל.</p>
        <fieldset className="about-options">
          <legend className="sr-only">איפה תרצו לבלות את היום?</legend>
          {invitations.map(({ id, icon: Icon, label }, i) => (
            <label key={id}>
              <input
                type="radio"
                className="sr-only"
                name="about-day"
                value={id}
                defaultChecked={i === 0}
                aria-controls={"idea-" + id}
              />
              <span>
                <Icon aria-hidden="true" />
                {label}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="about-answers" aria-live="polite" aria-atomic="true">
          {invitations.map(({ id, title, text, photo, slug, link }) => {
            const trek = id === "trail";
            const page = (trek ? treks : experiences).find((item) => item.sourceSlug === slug);
            return (
              <div id={"idea-" + id} className="about-answer" key={id}>
                <img
                  src={photo.src}
                  alt={photo.alt}
                  width={1000}
                  height={750}
                  loading="lazy"
                  decoding="async"
                />
                <h3 className="p-h3">{title}</h3>
                <p>{text}</p>
                {page && (
                  <Link
                    className="p-link"
                    to={trek ? "/treks/$slug" : "/experiences/$slug"}
                    params={{ slug: page.slug }}
                  >
                    {link}
                    <ArrowLeft aria-hidden="true" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function AboutPage() {
  const whatsapp = whatsappHref(
    "היי אוהד, קראתי עליך באתר השביל הזה ואשמח לדבר איתך על הטיול שלי בהימלאיה.",
  );
  return (
    <>
      <div className="about-opening">
        <PageHero
          illustration="map"
          kicker="קצת עליי"
          title={
            <>
              נעים להכיר, <span>אני אוהד הרץ</span>
            </>
          }
          lead={firstWords}
          image={<Portrait />}
          actions={
            <>
              <Link className="p-btn p-btn-primary" to="/contact">
                בואו נדבר <ArrowLeft aria-hidden="true" />
              </Link>
              {whatsapp && (
                <a className="p-link" href={whatsapp} target="_blank" rel="noopener noreferrer">
                  <WhatsappIcon />
                  כתבו לי בוואטסאפ
                </a>
              )}
            </>
          }
        />
      </div>
      <section className="p-mist p-section about-story">
        <div className="site-frame">
          <div>
            <p className="p-kicker">איך הכול התחיל</p>
            <h2 className="p-h2 sketch-range">מרמות מנשה להימלאיה</h2>
          </div>
          <div className="about-story-text">
            <p>
              אחרי הצבא יצאתי לטיול הגדול. תכננתי להספיק כמעט את כל המזרח, אבל כשהגעתי להודו ולנפאל
              נשארתי שם הרבה יותר ממה שחשבתי.
            </p>
            <p>
              חזרתי הביתה לרמות מנשה עם אהבה גדולה לנפאל, לאנשים שפגשתי בה ולשבילים שהלכתי בהם. היום
              אני זוכה להכיר את אותם המקומות גם דרך העיניים שלכם.
            </p>
            <p>
              ספרו לי על רגע אחד שנשאר איתכם מטיול קודם. מה היה בו שהייתם שמחים לחוות שוב? משם כבר
              קל יותר להבין איפה כדאי להתעכב, כמה ללכת בכל יום ומה להשאיר פתוח.
            </p>
          </div>
        </div>
      </section>

      <FirstConversation />

      <section className="site-frame p-section about-faq">
        <div>
          <p className="p-kicker">לפני שיוצאים לדרך</p>
          <h2 className="p-h2">מה תרצו לדעת על התכנון איתי?</h2>
          <Link className="p-link" to="/match">
            לשאלון ההכוונה לטיול בנפאל <ArrowLeft aria-hidden="true" />
          </Link>
        </div>
        <FaqList items={aboutFaq} />
      </section>

      <div className="site-frame about-goodbye">
        <aside className="match-prompt">
          <img className="match-prompt-scenery" src={heroPhotos[2].src} loading="lazy" alt="" />
          <div>
            <h2 className="p-h3">עכשיו תורכם לספר לי</h2>
            <p>
              מה משך אתכם להימלאיה? אפשר להתחיל מתמונה, משאלה או מחלום שמלווה אתכם כבר שנים. אני ממש
              מחכה לשיחה איתכם.
            </p>
          </div>
          <div className="match-prompt-actions">
            <Link className="p-btn p-btn-primary" to="/contact">
              לטופס יצירת קשר <ArrowLeft aria-hidden="true" />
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
