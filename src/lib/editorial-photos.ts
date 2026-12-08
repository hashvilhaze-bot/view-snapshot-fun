import { journalPhotos } from "./journal/photos";
// Original photos and captions are replaced together, including the stable media library address.
const images = {
  "yoga-rest-3": {
    file: "tea",
    alt: "כוס תה חלב על מעקה עץ מול גבעות מיוערות",
    caption: "תה במרפסת",
  },
  "annapurna-2": {
    file: "forest",
    alt: "מדרגות אבן בין שורשים מכוסי טחב ועצי רודודנדרון",
    caption: "הליכה ביער רודודנדרון",
  },
  "rafting-2": {
    file: "water",
    alt: "ערוץ נהר ירוק בין מדרונות מיוערים וגדה חלוקית",
    caption: "רגע שקט בין האשדות",
  },
  "kathmandu-3": {
    file: "momo",
    alt: "כיסוני מומו בכלי אידוי ולצדם קערית רוטב",
    caption: "מומו ורוטב עגבניות",
  },
  "villages-2": {
    file: "kitchen",
    alt: "מגש עם אורז, קערית דאל וירקות על שולחן ליד חלון",
    caption: "ארוחת דאל באט",
  },
  "villages-3": {
    file: "terrace",
    alt: "שביל אבן בין טרסות ירוקות ובתי כפר בגבעות",
    caption: "הליכה בין הטרסות",
  },
  "yoga-rest-1": {
    file: "rest",
    alt: "מזרן יוגה מגולגל וכוס חרס במרפסת עץ מול גבעות",
    caption: "מרפסת לתרגול ומנוחה",
  },
  "yoga-rest-2": {
    file: "garden",
    alt: "ערסל בין עצים וכיסא עץ בגן בית הארחה",
    caption: "אחר הצהריים בגן",
  },
  "rafting-1": {
    file: "river",
    alt: "חותרים בקסדות וחגורות ציפה עוברים ברפסודה כחולה בין אשדות",
    caption: "יום חתירה בנהר",
  },
  "rafting-3": {
    file: "camp",
    alt: "אוהלי לינה ורפסודה על גדה חולית מול מדרון מיוער",
    caption: "לינה ליד הנהר",
  },
  "annapurna-3": {
    file: "teahouse",
    alt: "בית אבן עם גג פח כחול וספסל עץ על שביל מיוער",
    caption: "עצירה בבית תה",
  },
};

const existingPhotos = {
  "kathmandu-4": journalPhotos.stupa,
  "pokhara-1": journalPhotos.lake,
  "villages-1": journalPhotos.village,
};

export function editorialPhoto(key: keyof typeof images | keyof typeof existingPhotos) {
  if (key in existingPhotos) {
    const photo = existingPhotos[key as keyof typeof existingPhotos];
    return {
      src: photo.src,
      alt: photo.alt,
      caption: photo.name,
      credit: { author: photo.author, source: photo.source },
    };
  }
  const p = images[key as keyof typeof images];
  return { src: "/travel-images/" + p.file + ".webp", alt: p.alt, caption: p.caption + " (המחשה)" };
}

export function editorialMediaUrl(path: string) {
  const name = /^\/media\/site\/gallery\/([\w-]+)\.jpg$/.exec(path)?.[1];
  return name && (Object.hasOwn(images, name) || Object.hasOwn(existingPhotos, name))
    ? editorialPhoto(name as keyof typeof images).src
    : undefined;
}
