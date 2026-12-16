import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/page";
import { managedMeta } from "@/lib/public-meta";
export const Route = createFileRoute("/thank-you")({
  head: ({ match }) => {
    const head = managedMeta(
      match.context.cms,
      "תודה על הפנייה | השביל הזה",
      "הפנייה התקבלה אצל השביל הזה.",
      "/thank-you",
    );
    return {
      ...head,
      meta: [
        ...head.meta.filter((m) => !("name" in m && m.name === "robots")),
        { name: "robots", content: "noindex,follow" },
      ],
    };
  },
  component: () => (
    <PageHero
      illustration="route"
      kicker="השביל הזה"
      title="תודה שכתבתם לי"
      lead="הפנייה שלכם התקבלה. אחזור אליכם לפי הפרטים שהשארתם. בינתיים אפשר להכיר את המסלולים ולשמור רעיונות לטיול."
      actions={
        <>
          <a className="p-btn p-btn-primary" href="/treks">
            לגלות את הטרקים בנפאל
          </a>
          <a className="p-link" href="/knowledge">
            למרכז הידע
          </a>
        </>
      }
    />
  ),
});
