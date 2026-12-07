import { createFileRoute, Link } from "@tanstack/react-router";
import heroHimalaya from "@/assets/hero-himalaya.jpg";
import ohadPhotoAsset from "@/assets/ohad-coffee-portrait.jpg.asset.json";
import { ManagedForm } from "@/components/managed-form";
import { defaultForm } from "@/lib/page-presentation";
import { galleries } from "@/lib/galleries";
import { whatsappHref } from "@/lib/leads";
import { publishedCatalog } from "@/lib/published-catalog";
import { HOME_FAQ, faqSchema } from "@/lib/treks/itineraries";
import { FaqList } from "@/components/renewed/faq";
import { homePhotos } from "@/lib/home-photos";
import { HomeHero } from "@/components/renewed/home-hero";

import { managedMeta } from "@/lib/public-meta";
import { defaultHomeTitle, defaultHomeDescription } from "@/lib/site-controls";
import { heroPhotos } from "@/lib/home-hero-photos";
import { publishedHome } from "@/lib/home-content";
import { LibrarySections } from "@/components/library-sections";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const home = await publishedHome(),
      doc = context.item?.doc;
    if (!doc) return home;
    const unchanged =
      [home.titleStart, home.titleAccent, home.titleEnd].filter(Boolean).join(" ") === doc.title;
    const fieldsTitle = [
      doc.fields["titleStart"],
      doc.fields["titleAccent"],
      doc.fields["titleEnd"],
    ]
      .filter(Boolean)
      .join(" ");
    const parts =
      doc.fields["titleStart"] && (fieldsTitle === doc.title || unchanged)
        ? {
            titleStart: doc.fields["titleStart"],
            titleAccent: doc.fields["titleAccent"] ?? "",
            titleEnd: doc.fields["titleEnd"] ?? "",
          }
        : unchanged
          ? {}
          : { titleStart: doc.title, titleAccent: "", titleEnd: "" };
    return { ...home, ...parts, intro: doc.summary, kicker: doc.fields["kicker"] ?? home.kicker };
  },
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      defaultHomeTitle,
      defaultHomeDescription,
      "/",
      "website",
      heroPhotos[0].src,
    ),
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(faqSchema(HOME_FAQ)) },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "TravelAgency",
          name: match.context.cms?.controls?.site_brand?.name || "השביל הזה",
          areaServed: "Nepal",
        }),
      },
    ],
  }),
  component: Home,
});

const STEPS: [string, string][] = [
  [
    "שיחה שמתחילה בכם",
    "מי נוסע, איך הקבוצה מורכבת, מה תרצו לראות, מה התקציב ואיזו רמת קושי מתאימה למשתתפים.",
  ],
  ["תוכנית מסודרת בעברית", "בונים לוח זמנים לטיול, עם זמן להליכות, לביקורים, למעברים ולמנוחה."],
  [
    "הכנה לקראת הנסיעה",
    "המלצות ציוד, טיפים מניסיון אישי והכוונה לגבי מה להביא מהארץ ומה אפשר לקנות בנפאל.",
  ],
  [
    "קשר עד החזרה",
    "החברה המקומית מארגנת ומבצעת בשטח. אני מלווה אתכם ומסייע בתיאום מולה לפי הצורך לאורך הטיול.",
  ],
];

function Home() {
  const { cms, item } = Route.useRouteContext();
  const { treks, experiences } = publishedCatalog(cms);
  const contactForm = item?.doc.presentation?.form ?? defaultForm(true, true);
  const mountainRoute = treks.find((t) => t.sourceSlug === "manaslu-circuit"),
    city = experiences.find((e) => e.sourceSlug === "kathmandu"),
    lakeside = experiences.find((e) => e.sourceSlug === "pokhara");
  const mountains = galleries["manaslu-circuit"]?.[0];
  const alley = galleries["kathmandu"]?.[0];
  const lake = galleries["pokhara"]?.[0];
  const village = galleries["villages"]?.[0];
  const wa = whatsappHref();

  return (
    <>
      {/* HERO */}
      <HomeHero
        content={Route.useLoaderData()}
        summaryRich={Route.useRouteContext().item?.doc.summaryRich}
      />
      <LibrarySections sections={Route.useRouteContext().item?.doc.sections ?? []} />

      {/* INTRO */}
      <section className="p-section">
        <div className="p-wrap grid gap-8 md:grid-cols-[1fr_1.4fr] md:gap-16">
          <div>
            <p className="p-kicker">קודם מכירים. אחר כך מתכננים.</p>
            <h2 className="p-h2 mt-3">מי נוסע איתכם, ומה חשוב לכם?</h2>
          </div>
          <div className="p-read space-y-4 p-muted">
            <p>
              בטיול קבוצתי יש כמה אנשים, ולכל אחד דברים אחרים שחשובים לו. אני מקשיב למה שתרצו לראות
              ולעשות, בודק איתכם את רמת הקושי והקצב, ומגבש תוכנית שמתאימה להרכב הקבוצה.
            </p>
            <p>
              יש לכם חופשה ארוכה בפסח, בראש השנה או במועד אחר? נתחיל מהזמן שעומד לרשותכם ומהתקציב,
              ונחשוב איך לשלב בו את המקומות והחוויות שמעניינים אתכם.
            </p>
            <a href="#process" className="p-link inline-block" style={{ color: "var(--p-ink)" }}>
              מה כולל התכנון והליווי ←
            </a>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="nepal" className="pb-12 md:pb-20" style={{ scrollMarginTop: "5.25rem" }}>
        <div className="p-wrap">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="p-kicker">טרקים, תרבות, כפרים וזמן מול האגם</p>
              <h2 className="p-h2 mt-2">יש הרבה דרכים לחוות את נפאל</h2>
            </div>
            <p className="p-muted max-w-[36ch] text-[1rem]">
              נכיר את האפשרויות ונבחר מה מתאים. אפשר גם לשלב כמה כיוונים בטיול אחד.
            </p>
          </div>
          <div className="motion-group mt-8 grid gap-4 md:grid-cols-[1.3fr_1fr_1fr]">
            {mountains && mountainRoute && (
              <Link to="/treks/$slug" params={{ slug: mountainRoute.slug }} className="p-cat">
                <img src={mountains.src} alt={mountains.alt} loading="lazy" />
                <span className="p-cat-shade" />
                <span className="p-cat-body">
                  <span className="p-h3 block text-[1.625rem]">ללכת אל ההרים</span>
                  <span className="mt-1 block text-[0.9375rem]">
                    הליכות קצרות וטרקים בהימלאיה · לדוגמה: {mountainRoute.name}
                  </span>
                </span>
              </Link>
            )}
            {alley && city && (
              <Link to="/experiences/$slug" params={{ slug: city.slug }} className="p-cat">
                <img src={alley.src} alt={alley.alt} loading="lazy" />
                <span className="p-cat-shade" />
                <span className="p-cat-body">
                  <span className="p-h3 block text-[1.625rem]">להכיר מקרוב</span>
                  <span className="mt-1 block text-[0.9375rem]">סמטאות, מקדשים וכפרים</span>
                </span>
              </Link>
            )}
            {lake && lakeside && (
              <Link to="/experiences/$slug" params={{ slug: lakeside.slug }} className="p-cat">
                <img src={lake.src} alt={lake.alt} loading="lazy" />
                <span className="p-cat-shade" />
                <span className="p-cat-body">
                  <span className="p-h3 block text-[1.625rem]">לקחת את הזמן</span>
                  <span className="mt-1 block text-[0.9375rem]">אגם, נוף הרים וקצב רגוע</span>
                </span>
              </Link>
            )}
          </div>
          <nav data-site-list="trek" aria-label="טרקים בנפאל" className="p-trek-links mt-7">
            {treks.map((t) => (
              <Link
                data-site-card="trek-link"
                data-site-key={t.sourceSlug}
                to="/treks/$slug"
                params={{ slug: t.slug }}
                key={t.slug}
              >
                {t.name}
              </Link>
            ))}
          </nav>
          <p className="mt-6 text-center">
            <Link to="/match" className="p-link" style={{ color: "var(--p-ink)" }}>
              עוד לא יודעים מה מתאים? עזרו לי למצוא כיוון ←
            </Link>
          </p>
        </div>
      </section>

      {/* OHAD */}
      <section className="p-section p-mist">
        <div className="p-wrap p-photo-pair">
          {homePhotos.slice(0, 2).map((p, i) => (
            <figure className="m-0" key={p.src}>
              <div className={i === 0 ? "p-depth-frame" : "p-photo-frame"}>
                <img
                  data-p-depth={i === 0 ? "" : undefined}
                  src={p.src}
                  srcSet={p.srcSet}
                  sizes="(max-width: 767px) calc(100vw - 40px), 640px"
                  alt={p.alt}
                  loading="lazy"
                  decoding="async"
                  width={1200}
                  height={800}
                />
              </div>
              <figcaption className="p-muted mt-3">{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section id="about" className="p-mist" style={{ scrollMarginTop: "5.25rem" }}>
        <div className="grid md:grid-cols-[1.1fr_1fr]">
          <div className="px-5 py-12 md:px-16 md:py-20">
            <div className="max-w-[35rem]">
              <p className="p-kicker">נעים להכיר, אני אוהד</p>
              <h2 className="p-h2 mt-3">
                איתי מתכננים.
                <br />
                בנפאל יוצאים לדרך.
              </h2>
              <div className="mt-6 space-y-4 p-muted">
                <p>
                  הגעתי לנפאל אחרי הצבא, ונשארתי בה הרבה יותר ממה שתכננתי. היום אני מביא לתכנון
                  הטיול שלכם גם את ההיכרות שלי עם המקום וגם את תשומת הלב לאנשים שנוסעים.
                </p>
                <p>
                  כסוכן ומתכנן הטיול, אני מרכז את ההיכרות, בניית התוכנית וההכנה לנסיעה. במהלך הטיול
                  אני נשאר בקשר ומסייע בתיאום בין הקבוצה לחברה המקומית לפי הצורך, עד החזרה הביתה.
                </p>
              </div>
              <dl className="p-rule m-0 mt-8 grid gap-6 pt-6 sm:grid-cols-2">
                <div>
                  <dt className="p-kicker text-[0.8125rem]">אוהד הרץ</dt>
                  <dd className="m-0 mt-1 font-semibold">תכנון וקשר אישי</dd>
                  <dd className="m-0 p-muted text-[0.9375rem]">
                    היכרות, הכנה ותיאום מול החברה המקומית
                  </dd>
                </div>
                <div>
                  <dt className="p-kicker text-[0.8125rem]">סוכנות שלום בנפאל</dt>
                  <dd className="m-0 mt-1 font-semibold">ארגון וביצוע בשטח</dd>
                  <dd className="m-0 p-muted text-[0.9375rem]">הלינות, הנסיעות והשירותים שסוכמו</dd>
                </div>
              </dl>
              <Link
                to="/about"
                className="p-link mt-8 inline-block"
                style={{ color: "var(--p-ink)" }}
              >
                להכיר את האנשים שמאחורי השביל ←
              </Link>
            </div>
          </div>
          <div className="relative min-h-[26.25rem]">
            <img
              src={ohadPhotoAsset.url}
              alt="אוהד בהפסקת קפה בשביל בנפאל, מחזיק שקית קפה"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="p-tag">אוהד הרץ · השביל הזה</span>
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section id="process" className="p-section" style={{ scrollMarginTop: "5.25rem" }}>
        <div className="p-wrap">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="p-kicker">מהשיחה הראשונה ועד החזרה</p>
              <h2 className="p-h2 mt-2">מה מקבלים לאורך הדרך?</h2>
            </div>
            <p className="p-muted max-w-[34ch] text-[1rem]">
              תכנון אישי, הכנה לנסיעה וקשר שממשיך גם במהלך הטיול.
            </p>
          </div>
          <ol className="motion-group mt-10 grid list-none gap-8 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="p-rule pt-5">
                <span className="text-[0.875rem] font-semibold" style={{ color: "var(--p-cta)" }}>
                  0{i + 1}
                </span>
                <h3 className="p-h3 mt-2">{t}</h3>
                <p className="p-muted mt-2 text-[1rem]">{d}</p>
              </li>
            ))}
          </ol>
          <div
            className="p-mist mt-10 grid gap-3 rounded-[0.375rem] p-6 md:grid-cols-[auto_1fr] md:gap-10"
            style={{ borderInlineStart: "3px solid var(--p-accent)" }}
          >
            <p className="m-0 font-semibold">איך זה נראה בתכנון עצמו?</p>
            <p className="m-0 p-muted text-[1rem]">
              אם בקבוצה יש העדפות שונות, נברר מי רוצה ללכת יותר ומי מעדיף זמן רגוע, כמה זמן להקדיש
              לכל מקום ואיך להכין את המעברים. את הבחירות האלה נתרגם לתוכנית ונתאם מול החברה המקומית.
            </p>
          </div>
        </div>
      </section>

      {/* EXAMPLE */}
      {village && (
        <section className="pb-12 md:pb-20">
          <div className="p-wrap grid items-center gap-8 md:grid-cols-2 md:gap-16">
            <div>
              <p className="p-kicker">רעיון לטיול, כנקודת התחלה</p>
              <h2 className="p-h2 mt-3">
                קצת עיר.
                <br />
                קצת שבילים.
                <br />
                זמן פשוט להיות.
              </h2>
              <div className="mt-5 space-y-3 p-muted">
                <p>
                  להתחיל בסמטאות של קטמנדו, להמשיך להליכה בין כפרים ולסיים בכמה ימים מול האגם
                  בפוקרה.
                </p>
                <p>זה כיוון שאפשר לפתח יחד. את משך הטיול, ההליכות והסדר נתאים לעונה, לזמן ולכם.</p>
              </div>
              <p className="p-rule mt-6 pt-4 text-[0.9375rem]">קטמנדו ← כפרים ושבילים ← פוקרה</p>
            </div>
            <div className="motion-reveal relative">
              <img
                src={village.src}
                alt={village.alt}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-[0.375rem] object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="pb-12 md:pb-20">
        <div className="p-wrap p-photo-pair p-photo-pair-reverse p-detail-pair">
          {homePhotos.slice(2).map((p) => (
            <figure className="m-0" key={p.src}>
              {p === homePhotos[3] ? (
                <div className="p-photo-story" data-p-photo-story>
                  <div className="p-story-wide" data-p-story-frame>
                    <img
                      src={p.src}
                      srcSet={p.srcSet}
                      sizes="(max-width: 767px) calc(100vw - 40px), 640px"
                      alt={p.alt}
                      loading="lazy"
                      decoding="async"
                      width={1200}
                      height={800}
                    />
                  </div>
                  <div className="p-story-details">
                    <div className="p-story-detail p-story-trail" data-p-story-frame>
                      <img
                        src={p.src}
                        alt="תקריב מתוך אותו צילום: מטיילים בשביל שבין הטרסות"
                        loading="lazy"
                        decoding="async"
                        width={960}
                        height={640}
                      />
                    </div>
                    <div className="p-story-detail p-story-bridge" data-p-story-frame>
                      <img
                        src={p.src}
                        alt="תקריב מתוך אותו צילום: גשר מעל הנחל ובתי הכפר על המדרון"
                        loading="lazy"
                        decoding="async"
                        width={960}
                        height={640}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <img
                  src={p.src}
                  srcSet={p.srcSet}
                  sizes="(max-width: 767px) calc(100vw - 40px), 640px"
                  alt={p.alt}
                  loading="lazy"
                  decoding="async"
                  width={1200}
                  height={800}
                />
              )}
              <figcaption className="p-muted mt-3">{p.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section id="faq" className="p-section p-rule" style={{ scrollMarginTop: "5.25rem" }}>
        <div className="p-wrap grid gap-8 md:grid-cols-[1fr_1.6fr] md:gap-16">
          <div>
            <p className="p-kicker">לפני שמתחילים</p>
            <h2 className="p-h2 mt-3">מה חשוב לכם לדעת על הטיול?</h2>
            {wa && (
              <p className="p-muted mt-4 text-[1rem]">
                יש שאלה נוספת?{" "}
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-link"
                  style={{ color: "var(--p-ink)" }}
                >
                  אפשר לשאול אותי
                </a>
              </p>
            )}
          </div>
          <div>
            <FaqList items={HOME_FAQ} />
          </div>
        </div>
      </section>

      <section className="home-contact p-section" aria-labelledby="home-contact-title">
        <div className="p-wrap">
          <div className="home-contact-grid">
            <div className="home-contact-copy p-on-photo">
              <img src={heroHimalaya} alt="" loading="lazy" width={1000} height={750} />
              <div className="home-contact-intro">
                <h2 id="home-contact-title" className="p-h2">
                  איזה טיול לנפאל מתאים לכם?
                </h2>
                <p>
                  טרק בין הפסגות, כמה ימים בכפרים או שילוב של שניהם? ספרו לי מה מושך אתכם. נחשוב יחד
                  על מסלול שמתאים לזמן ולקצב שלכם.
                </p>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer">
                    מעדיפים לכתוב לי בוואטסאפ?
                  </a>
                )}
              </div>
            </div>
            <ManagedForm compact config={contactForm} sitekey={cms.integrations.turnstile || ""} />
          </div>
        </div>
      </section>
    </>
  );
}
