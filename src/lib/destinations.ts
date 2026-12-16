import { journalPhotos } from "@/lib/journal/photos";
import tibetImg from "@/assets/destinations/tibet.jpg";

/**
 * Destination registry. "השביל הזה" is the brand; Nepal is simply the most
 * developed destination today. Each destination has its own route and can grow
 * independently — nothing here forces symmetry between them.
 */
export type DestinationSlug = "nepal" | "bhutan" | "tibet";

export type Destination = {
  slug: DestinationSlug;
  /** Hebrew name as shown in navigation and cards. */
  name: string;
  /** Route path for this destination's page. */
  to: string;
  /** One short line about the character of the place. */
  character: string;
  /** A few sentences for the destinations page card. */
  blurb: string;
  cta: string;
  image: string;
  imageAlt: string;
  /** developed = full content today; opening = base page, content still coming. */
  status: "developed" | "opening";
};

export const destinations: Destination[] = [
  {
    slug: "nepal",
    name: "נפאל",
    to: "/nepal",
    character: "מהסמטאות של קטמנדו לשבילי ההימלאיה",
    blurb:
      "בנפאל התאהבתי בהימלאיה. כאן אפשר לצאת לטרק ארוך, ללכת יום אחד בין כפרים או לשבת בכיכר בקטמנדו ולראות איך העיר מתעוררת. ספרו לי מה מושך אתכם ונחשוב מה לשלב בדרך.",
    cta: "לגלות את נפאל",
    image: journalPhotos.mountain.src,
    imageAlt: journalPhotos.mountain.alt,
    status: "developed",
  },
  {
    slug: "bhutan",
    name: "בהוטן",
    to: "/destinations/bhutan",
    character: "מנזרים ועמקים בהימלאיה המזרחית",
    blurb:
      "לעלות ביער לתצפית על מנזר קן הנמר, להכיר את מלאכת האריגה בטימפו או לחצות גשר תלוי בפונאקה. לכל בחירה מתאים קצב אחר.",
    cta: "לגלות את בהוטן",
    image: journalPhotos.monastery.src,
    imageAlt: journalPhotos.monastery.alt,
    status: "opening",
  },
  {
    slug: "tibet",
    name: "טיבט",
    to: "/destinations/tibet",
    character: "העיר העתיקה של להסה ומרחבי הרמה הטיבטית",
    blurb:
      "מהרחוב שמקיף את מקדש ג׳וקהאנג ועד למים הכחולים של אגם ימדרוק. בואו להכיר כמה מקומות בטיבט ולגלות איך הגובה וההיתרים משפיעים על התכנון.",
    cta: "לגלות את טיבט",
    image: tibetImg,
    imageAlt: "אגם יַמְדְרוֹק מתפתל בין מדרונות חומים ברמה הטיבטית תחת עננים לבנים",
    status: "opening",
  },
];

export function destinationBySlug(slug: DestinationSlug) {
  return destinations.find((d) => d.slug === slug)!;
}
