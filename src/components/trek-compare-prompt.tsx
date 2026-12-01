import { Columns3, ArrowLeft } from "lucide-react";

export function TrekComparePrompt({ slug }: { slug?: string }) {
  const href = "/treks/compare" + (slug ? "?trek=" + encodeURIComponent(slug) : "");
  return (
    <aside className="compare-prompt" aria-label="השוואת מסלולים">
      <span className="compare-sign">
        <Columns3 aria-hidden="true" />
      </span>
      <div>
        <h2 className="p-h3">{slug ? "איך הטרק הזה בהשוואה לאחרים?" : "איזה טרק מתאים לכם?"}</h2>
        <p>השוו עד שלושה מסלולים זה לצד זה לפי ימי הליכה, גובה ורמת מאמץ.</p>
      </div>
      <a className="p-btn p-btn-primary" href={href}>
        להשוואת מסלולים <ArrowLeft aria-hidden="true" />
      </a>
    </aside>
  );
}
