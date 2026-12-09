import { editorialPhoto } from "./editorial-photos";
import { gosaikundaCredit, khopraCredit } from "./treks/photo-credits";
import manaslu1 from "@/assets/gallery/manaslu-1.jpg";
import manaslu2 from "@/assets/gallery/manaslu-2.jpg";
import manaslu3 from "@/assets/gallery/manaslu-3.jpg";
import manaslu4 from "@/assets/gallery/manaslu-4.jpg";
import annapurna1 from "@/assets/gallery/annapurna-1.jpg";
import annapurna4 from "@/assets/gallery/annapurna-4.jpg";
import ph1 from "@/assets/gallery/pokhara-hills-1.jpg";
import ph2 from "@/assets/gallery/pokhara-hills-2.jpg";
import ph3 from "@/assets/gallery/pokhara-hills-3.jpg";
import ph4 from "@/assets/gallery/pokhara-hills-4.jpg";
import ktm1 from "@/assets/gallery/kathmandu-1.jpg";
import ktm2 from "@/assets/gallery/kathmandu-2.jpg";
import pkr2 from "@/assets/gallery/pokhara-2.jpg";
import pkr3 from "@/assets/gallery/pokhara-3.jpg";
import chit1 from "@/assets/gallery/chitwan-1.jpg";
import chit2 from "@/assets/gallery/chitwan-2.jpg";
import chit3 from "@/assets/gallery/chitwan-3.jpg";
import poon1 from "@/assets/gallery/poonhill-1.jpg";
import poon2 from "@/assets/gallery/poonhill-2.jpg";
import poon3 from "@/assets/gallery/poonhill-3.jpg";
import mardi1 from "@/assets/gallery/mardi-1.jpg";
import mardi2 from "@/assets/gallery/mardi-2.jpg";
import lang1 from "@/assets/gallery/langtang-1.jpg";
import lang2 from "@/assets/gallery/langtang-2.jpg";
import lang3 from "@/assets/gallery/langtang-3.jpg";
import acirc1 from "@/assets/gallery/acircuit-1.jpg";
import acirc2 from "@/assets/gallery/acircuit-2.jpg";
import acirc3 from "@/assets/gallery/acircuit-3.jpg";
import ebc1 from "@/assets/gallery/everest-1.jpg";
import ebc2 from "@/assets/gallery/everest-2.jpg";
import ebc3 from "@/assets/gallery/everest-3.jpg";

import khopra from "@/assets/gallery/khopra-danda.jpg";
import gosaikunda from "@/assets/gallery/gosaikunda.jpg";

export type Photo = { src: string; alt: string; caption: string; credit?: { author: string; source: string } };

/**
 * Gallery entries carry source attribution where it is documented.
 * Each gallery mixes landscape, trail, village/lodging, people and one
 * distinctive detail, so a visitor can picture the day, not just the view.
 */
export const galleries: Record<string, Photo[]> = {
  gosaikunda: [{ src: gosaikunda, alt: "אגם גוסאיקונדה בין המדרונות הגבוהים של לנגטנג", caption: "אגם גוסאיקונדה", credit: gosaikundaCredit }],
  "khopra-danda": [{ src: khopra, alt: "פסגת דהאולגירי כפי שהיא נראית מרכס קופרה דנדה", caption: "דהאולגירי מרכס קופרה", credit: khopraCredit }],
  "manaslu-circuit": [
    {
      src: manaslu1,
      alt: "אור הזריחה צובע את פסגת מנסלו בזהב מעל המדרונות המוצלים",
      caption: "אור ראשון על מנסלו",
    },
    {
      src: manaslu2,
      alt: "גשר תלוי חוצה ערוץ מתחת לפסגות המושלגות באזור מנסלו",
      caption: "הגשר מעל הערוץ",
    },
    {
      src: manaslu3,
      alt: "בתי כפר ושדות בעמק רחב מול רכסי ההימלאיה באזור מנסלו",
      caption: "כפר בעמק מנסלו",
    },
    {
      src: manaslu4,
      alt: "העמק הקרחוני ליד בימתאנג נפתח בין מדרונות כהים לפסגות מושלגות",
      caption: "עמק בימתאנג",
    },
  ],
  "annapurna-base-camp": [
    {
      src: annapurna1,
      alt: "אור ראשון נשפך מעבר למדרון באגן של מחנה הבסיס באנפורנה",
      caption: "הבוקר במחנה הבסיס",
    },
    editorialPhoto("annapurna-2"),
    editorialPhoto("annapurna-3"),
    {
      src: annapurna4,
      alt: "פסגת מצ׳אפוצ׳רה חדה ומושלגת מעל מבני מחנה הבסיס של אנפורנה",
      caption: "מצ׳אפוצ׳רה ממחנה הבסיס",
    },
  ],
  "poon-hill": [
    {
      src: poon1,
      alt: "רכס מושלג מתרומם מעל היער באור הבוקר, במבט מפון היל",
      caption: "בוקר בפון היל",
    },
    {
      src: poon2,
      alt: "שביל אבן בין עצים מוביל לעבר פסגות ההימלאיה בדרך לתצפית פון היל",
      caption: "השביל לפון היל",
    },
    {
      src: poon3,
      alt: "שער הכניסה הצבעוני לכפר גורפאני ולצדו בתי הכפר על המדרון",
      caption: "השער של גורפאני",
    },
  ],
  "mardi-himal": [
    {
      src: mardi1,
      alt: "האור נופל על הרכס המושלג של אנפורנה מעבר לשלוחה מיוערת בדרך למרדי הימאל",
      caption: "רכס אנפורנה משביל מרדי",
    },
    {
      src: mardi2,
      alt: "פרחים כתומים לפני רכס מרדי ומצ׳אפוצ׳רה, במבט מהשביל למחנה הבסיס של אנפורנה",
      caption: "מבט אל רכס מרדי משביל אנפורנה",
    },
  ],
  "langtang-valley": [
    {
      src: lang1,
      alt: "נחל זורם בין סלעים בדרך מלנגטנג לקיאנג׳ין, ופסגות ברקע",
      caption: "הדרך לקיאנג׳ין",
    },
    {
      src: lang2,
      alt: "ענני בוקר מתפזרים בין הרכסים המושלגים של לנגטנג",
      caption: "עננים מעל לנגטנג לירונג",
    },
    {
      src: lang3,
      alt: "מפל יורד ממצוק סלע ומתחתיו נפרש העמק הקרחוני בלנגטנג",
      caption: "מים מהקרחון",
    },
  ],
  "annapurna-circuit": [
    {
      src: acirc1,
      alt: "בתי אבן בכפר מנאנג מתחת למצוקים הגבוהים של אזור אנפורנה",
      caption: "בתי האבן במנאנג",
    },
    {
      src: acirc2,
      alt: "יאק ליד בית תה בשלג בדרך למעבר תורונג לה",
      caption: "בית תה בדרך לתורונג לה",
    },
    {
      src: acirc3,
      alt: "גשר תלוי עם דגלי תפילה חוצה ערוץ סלעי בסובב אנפורנה",
      caption: "גשר על שביל אנפורנה",
    },
  ],
  "everest-base-camp": [
    {
      src: ebc1,
      alt: "פסגות מוארות באור זהוב מעל קרחון קומבו באזור האוורסט",
      caption: "אור אחרון מעל קרחון קומבו",
    },
    {
      src: ebc2,
      alt: "גגות צבעוניים של בתי נמצ׳ה בזאר מצטופפים על המדרון מתחת לעננים",
      caption: "נמצ׳ה בזאר",
    },
    {
      src: ebc3,
      alt: "ענן לבן עולה מעל פסגת אמה דבלאם בעמק קומבו",
      caption: "אמה דבלאם מתוך העמק",
    },
  ],
  "pokhara-hills": [
    {
      src: ph1,
      alt: "אגם כחול למרגלות גבעות מיושבות ורכס ההימלאיה באופק ליד פוקרה",
      caption: "בין האגם לרכס",
    },
    {
      src: ph2,
      alt: "סמטת אבן בכפר גבעות נפאלי, בתים לבנים עם בסיס אדום ותרנגולות",
      caption: "סמטה בכפר",
    },
    {
      src: ph3,
      alt: "פסגות אנפורנה מעל גבעות סרנגקוט ובהן טרסות ובתי כפר",
      caption: "אנפורנה מעל סרנגקוט",
    },
    {
      src: ph4,
      alt: "כוס תה חלב על שולחן עץ במרפסת אכסניה, רכסים מיוערים מעורפלים",
      caption: "תה, לפני שיוצאים",
    },
  ],
  kathmandu: [
    {
      src: ktm1,
      alt: "דגלי תפילה נמתחים מראש הצריח המוזהב של סטופת סוויימבהונאת בקטמנדו",
      caption: "סוויימבהונאת, קטמנדו",
    },
    {
      src: ktm2,
      alt: "גגות פגודה מדורגים עולים מעל מבני הלבנים של כיכר דורבאר בפטאן",
      caption: "בין המקדשים של פטאן",
    },
    editorialPhoto("kathmandu-3"),
    editorialPhoto("kathmandu-4"),
  ],
  pokhara: [
    editorialPhoto("pokhara-1"),
    {
      src: pkr2,
      alt: "סירות עץ צבעוניות נחות במים הרדודים של אגם פווה, למרגלות ההרים בפוקרה",
      caption: "הסירות של אגם פווה",
    },
    {
      src: pkr3,
      alt: "פגודת השלום הלבנה נראית על גבעה ירוקה מעבר לעמק פוקרה",
      caption: "פגודת השלום מעבר לעמק",
    },
  ],
  villages: [
    editorialPhoto("villages-1"),
    editorialPhoto("villages-2"),
    editorialPhoto("villages-3"),
  ],
  rafting: [
    editorialPhoto("rafting-1"),
    editorialPhoto("rafting-2"),
    editorialPhoto("rafting-3"),
  ],
  "yoga-rest": [
    editorialPhoto("yoga-rest-1"),
    editorialPhoto("yoga-rest-2"),
    editorialPhoto("yoga-rest-3"),
  ],
  chitwan: [
    {
      src: chit1,
      alt: "קרנפה חד־קרנית עומדת ליד המים בין גדות עשב בצ׳יטוואן",
      caption: "על גדת הנהר בצ׳יטוואן",
    },
    {
      src: chit2,
      alt: "סירות עץ צרות קשורות זו לצד זו על גדת הנהר מול יער עטוף ערפל בצ׳יטוואן",
      caption: "הסירות לפני היציאה",
    },
    {
      src: chit3,
      alt: "אור כתום מעל חופת העצים שעל גדת הנהר בפארק צ׳יטוואן",
      caption: "אור נמוך על היער",
    },
  ],
};
