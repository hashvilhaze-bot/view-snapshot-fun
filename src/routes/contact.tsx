import { ManagedForm } from "@/components/managed-form";
import { defaultForm } from "@/lib/page-presentation";

import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHero } from "@/components/page";
import { MatchPrompt } from "@/components/content-navigation";
import { CONTACT_EMAIL, CONTACT_PHONE, whatsappHref } from "@/lib/leads";
import { managedMeta, PUBLIC_ORIGIN } from "@/lib/public-meta";
import { structuredData } from "@/lib/navigation-meta";
import portrait from "@/assets/ohad-coffee-portrait.jpg.asset.json";

export const Route = createFileRoute("/contact")({
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "צור קשר עם אוהד הרץ | השביל הזה",
      "שאלות על טרקים או על תכנון טיול אישי לנפאל? אפשר לשלוח פנייה לאוהד הרץ, לכתוב בוואטסאפ, להתקשר או לפנות בדוא״ל.",
      "/contact",
      "website",
      portrait.url,
    ),
    scripts: [
      structuredData({
        "@context": "https://schema.org",
        "@type": "ContactPage",
        url: PUBLIC_ORIGIN + "/contact",
        name: "צור קשר עם אוהד הרץ",
        inLanguage: "he",
        mainEntity: {
          "@type": "TravelAgency",
          name: match.context.cms?.controls?.site_brand?.name || "השביל הזה",
          url: PUBLIC_ORIGIN,
          telephone: "+972" + CONTACT_PHONE.replace(/\D/g, "").slice(1),
          email: CONTACT_EMAIL,
        },
      }),
    ],
  }),
  component: Contact,
});
function Contact() {
  const { item, cms } = Route.useRouteContext();
  const wa = whatsappHref();
  return (
    <>
      <PageHero
        kicker="צור קשר"
        title="דברו עם אוהד"
        actions={
          <div className="p-ctas">
            <a href="#contact-form" className="p-btn p-btn-primary">
              לטופס הפנייה
            </a>
            {wa && (
              <a className="p-btn p-btn-ghost" href={wa} target="_blank" rel="noopener noreferrer">
                לכתוב לאוהד
              </a>
            )}
          </div>
        }
        lead="יש לכם שאלה על טרק, עונה או רעיון לטיול? אפשר לכתוב כאן גם אם עדיין אין לכם תאריכים או מסלול."
      />
      <div className="site-frame contact-layout">
        <section id="contact-form">
          <ManagedForm
            config={item?.doc.presentation?.form ?? defaultForm(true)}
            sitekey={cms.integrations.turnstile || ""}
            contact
          />
        </section>
        <aside className="contact-direct">
          <img
            src={portrait.url}
            alt="אוהד הרץ בהפסקת קפה בנפאל"
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
          />
          <h2 className="p-h3">פנייה ישירה לאוהד</h2>
          {wa && (
            <a className="p-link" href={wa} target="_blank" rel="noopener noreferrer">
              לכתוב לאוהד
            </a>
          )}
          <a href={"tel:" + CONTACT_PHONE.replace(/-/g, "")}>
            טלפון <bdi>{CONTACT_PHONE}</bdi>
          </a>
          <a href={"mailto:" + CONTACT_EMAIL}>
            דוא״ל <bdi>{CONTACT_EMAIL}</bdi>
          </a>
        </aside>
      </div>
      <div className="site-frame contact-match">
        <MatchPrompt />
        <p>
          <a className="p-link" href="/accessibility">
            הצהרת נגישות
          </a>{" "}
          ·{" "}
          <a className="p-link" href="/privacy">
            מדיניות פרטיות
          </a>
        </p>
      </div>
    </>
  );
}
