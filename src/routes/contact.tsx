import { ManagedForm } from "@/components/managed-form";
import { defaultForm } from "@/lib/page-presentation";

import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/page";
import { MatchPrompt } from "@/components/content-navigation";
import { CONTACT_EMAIL, CONTACT_PHONE, whatsappHref } from "@/lib/leads";
import { managedMeta, PUBLIC_ORIGIN } from "@/lib/public-meta";
import { structuredData } from "@/lib/navigation-meta";
import { ohadPortrait } from "@/lib/ohad-portrait";

export const Route = createFileRoute("/contact")({
  head: ({ match }) => ({
    ...managedMeta(
      match.context.cms,
      "צור קשר עם אוהד הרץ | השביל הזה",
      "יש לכם שאלה על טיול בהימלאיה? כתבו לי כאן או בוואטסאפ, התקשרו אליי או שלחו לי מייל.",
      "/contact",
      "website",
      ohadPortrait.src,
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
        illustration="route"
        kicker="צור קשר"
        title="בואו נדבר על הטיול שלכם"
        actions={
          <div className="p-ctas">
            <a href="#contact-form" className="p-btn p-btn-primary">
              לטופס הפנייה
            </a>
            {wa && (
              <a className="p-btn p-btn-ghost" href={wa} target="_blank" rel="noopener noreferrer">
                כתבו לי בוואטסאפ
              </a>
            )}
          </div>
        }
        lead="אני אוהד הרץ. מתלבטים מתי לצאת או איזה טרק יתאים לכם? כתבו לי מה כבר יש לכם בראש ומה עוד פתוח. משם נתחיל."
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
            {...ohadPortrait}
            sizes="(min-width: 768px) 35vw, 100vw"
            loading="lazy"
            decoding="async"
          />
          <h2 className="p-h3">איך נוח לכם לדבר איתי?</h2>
          {wa && (
            <a className="p-link" href={wa} target="_blank" rel="noopener noreferrer">
              כתבו לי בוואטסאפ
            </a>
          )}
          <a href={"tel:" + CONTACT_PHONE.replace(/-/g, "")}>
            טלפון <bdi>{CONTACT_PHONE}</bdi>
          </a>
          <a href={"mailto:" + CONTACT_EMAIL}>
            מייל <bdi>{CONTACT_EMAIL}</bdi>
          </a>
        </aside>
      </div>
      <div className="site-frame contact-match">
        <MatchPrompt />
      </div>
    </>
  );
}
