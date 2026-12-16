import type { LibraryDoc, LibraryRow } from "./library";
import type { Question } from "./page-presentation";

export type GuideSlug = "bhutan" | "tibet";

type DestinationGuide = {
  title: string;
  lead: string;
  kicker: string;
  metaTitle: string;
  description: string;
  placesTitle: string;
  chapter: string;
  chapterLabel: string;
  sections: LibraryDoc["sections"];
  faq: Question[];
  prompt: string;
  message: string;
};

export const destinationGuides: Record<GuideSlug, DestinationGuide> = {
  bhutan: {
    title: "טיול לבהוטן בין עמקים ומנזרים",
    kicker: "ההימלאיה המזרחית",
    lead: "יש מי שחולם לטפס אל המנזר שעל המצוק בפארו. אחרים היו שמחים לבלות בוקר שלם בין שדות האורז של פונאקה. מה הייתם רוצים לראות מקרוב?",
    metaTitle: "טיול לבהוטן | פארו, טימפו ועמק פונאקה | השביל הזה",
    description:
      "כמה זמן לוקח לעלות למנזר קן הנמר, מה אפשר לראות בעמק פונאקה ומה חשוב לברר לפני טיול לבהוטן? רעיונות לתכנון לפי הקצב שלכם.",
    placesTitle: "מפארו לעמק פונאקה",
    chapter: "eastern-himalayas",
    chapterLabel: "לפרק על סיקים ובהוטן",
    sections: [
      {
        id: "paro",
        level: "h3",
        title: "פארו והדרך אל קן הנמר",
        blocks: [
          "מהעמק רואים את מנזר טאקצאנג כמו כתם לבן קטן על המצוק. כשעולים ביער ומגיעים לתצפית שממול, פתאום אפשר להבחין בגגות ובחלונות. אם זו התמונה שהביאה אתכם לבהוטן, הייתי מפנה לעלייה ולירידה את עיקר היום.",
        ],
      },
      {
        id: "thimphu",
        level: "h3",
        title: "הבדים של טימפו",
        blocks: [
          "בטימפו, בירת בהוטן, שווה להקדיש זמן למוזיאון של האקדמיה המלכותית לטקסטיל. נסו לבחור בגד אחד שמוצא חן בעיניכם ולהתקרב אליו. מה שנראה מרחוק כמו פס צבעוני מתגלה כדוגמה שלמה של חוטים שזורים.",
        ],
      },
      {
        id: "punakha",
        level: "h3",
        title: "גשר תלוי בעמק פונאקה",
        blocks: [
          "בפונאקה אפשר להתחיל בדזונג, המבצר שבו פועלים מנזר ומשרדי הממשל המקומי, ולהתעכב על ציורי הקיר. אחר כך אפשר לצאת אל הגשר התלוי מעל נהר פו צ׳ו. מאמצע הגשר רואים את העמק נפתח לשני הכיוונים.",
        ],
      },
    ],
    faq: [
      {
        id: "bhutan-walk",
        question: "כמה זמן לוקח לעלות למנזר קן הנמר ולחזור?",
        answer:
          "כדאי להקצות כחמש עד שש שעות להליכה הלוך ושוב, בהתאם לקצב ולעצירות. בדרך יש עלייה ממושכת ומדרגות. אם אתם מתלבטים לגבי המאמץ, אפשר לבדוק אילו תצפיות בדרך יתאימו לכם.",
      },
      {
        id: "bhutan-pace",
        question: "אפשר לטייל בבהוטן גם בלי טרק ארוך?",
        answer:
          "כן. אפשר לבנות את הטיול סביב ביקורים בעמקים, במוזיאונים ובמבצרים, ולשלב הליכות קצרות. ספרו לי כמה זמן נוח לכם ללכת ואם יש קושי בעליות או במדרגות, כדי שנוכל לבחור את העצירות בהתאם.",
      },
      {
        id: "bhutan-permit",
        question: "האם צריך ויזה ומדריך לטיול בבהוטן?",
        answer:
          "מטיילים עם דרכון ישראלי צריכים להסדיר ויזה מראש. לתכנון הביקור צריך להביא בחשבון גם ליווי של מדריך מקומי מוסמך. לפני שמזמינים טיסות חשוב לאמת את הדרישות העדכניות לפי הדרכון, התאריכים והמקומות שתרצו לבקר בהם.",
      },
      {
        id: "bhutan-budget",
        question: "מה כדאי לכלול בתקציב לטיול בבהוטן?",
        answer:
          "מלבד טיסות, לינה, אוכל, נסיעות והדרכה, יש להביא בחשבון אגרת ויזה והיטל יומי לפיתוח בר קיימא (SDF). בחלק מהאתרים משלמים גם דמי כניסה. כשמשווים הצעות כדאי לבדוק אילו תשלומים כבר כלולים במחיר.",
      },
    ],
    prompt:
      "ספרו לי מה הייתם בוחרים ליום הראשון בבהוטן וכמה זמן יש לכם. נברר יחד מה אפשרי בתאריכים שלכם.",
    message: "היי אוהד, קראתי על בהוטן באתר השביל הזה ואשמח לבדוק איתך אפשרויות לטיול.",
  },
  tibet: {
    title: "טיול לטיבט מלהסה לאגם ימדרוק",
    kicker: "מצפון להימלאיה",
    lead: "בסמטאות של להסה הולכים לצד עולי רגל. בהמשך הדרך, מעל אגם ימדרוק, קשה לראות איפה נגמרים המים ומתחיל עוד עיקול בין ההרים. איפה הייתם רוצים להתעכב?",
    metaTitle: "טיול לטיבט | להסה, אגם ימדרוק והכנות לדרך | השביל הזה",
    description:
      "מה רואים בעיר העתיקה של להסה ובאגם ימדרוק? רעיונות לטיול בטיבט ומה חשוב לברר מראש על היתרי כניסה, מרחקים והתאקלמות בגובה.",
    placesTitle: "מהעיר העתיקה אל האגם",
    chapter: "tibet",
    chapterLabel: "לפרק על החיים ברמה הטיבטית",
    sections: [
      {
        id: "barkhor",
        level: "h3",
        title: "בוקר בסמטאות בארקור",
        blocks: [
          "בלב להסה מקיפים עולי רגל את מקדש ג׳וקהאנג. לאורך ההקפה עוברים בין חנויות ודוכנים, ובסמטאות שמסתעפות ממנה אפשר לעצור לתה. אם מעניין אתכם להכיר את חיי היומיום בעיר, הייתי משאיר לבארקור בוקר שלם.",
        ],
      },
      {
        id: "potala",
        level: "h3",
        title: "ארמון הפוטאלה מקרוב",
        blocks: [
          "מרחוק רואים את הקירות הלבנים והאדומים של הפוטאלה עולים במדרגות על צלע ההר. בתוך הארמון, ששימש מעון חורף לדלאי לאמה, אפשר להתעכב על ציורי הקיר. אם תרצו לבקר בפנים, כדאי להביא בחשבון את העלייה במדרגות ולבדוק מראש את אפשרויות הכניסה.",
        ],
      },
      {
        id: "yamdrok",
        level: "h3",
        title: "הפיתולים של אגם ימדרוק",
        blocks: [
          "מדרום מערב ללהסה, בין מדרונות חשופים, נמתחות זרועות ארוכות של מים בצבע טורקיז. למי שאוהבים לצלם, כדאי להשאיר זמן לתצפית גם כשהעננים מסתירים את השמש. כשהאור חוזר, הצבע של המים משתנה.",
        ],
      },
    ],
    faq: [
      {
        id: "tibet-permit",
        question: "האם צריך אישור מיוחד כדי לבקר בטיבט?",
        answer:
          "כן. תיירים זרים זקוקים להיתר מיוחד לביקור באזור האוטונומי של טיבט. סוכנות מורשית בסין מטפלת בהיתר במסגרת טיול מאורגן. צריך לבדוק בנפרד את תנאי הכניסה לסין לפי הדרכון שלכם. הכללים וזמינות ההיתרים עשויים להשתנות.",
      },
      {
        id: "tibet-height",
        question: "צריך לתכנן התאקלמות גם לטיול בלי טרק?",
        answer:
          "כן. להסה עצמה נמצאת בגובה של כ־3,650 מטר מעל פני הים. גם בטיול שמתרכז בעיר צריך לתכנן את ההגעה ואת הלינות בהתאם לגובה ולהשאיר זמן להתאקלמות. כדאי להתייעץ עם מרפאת מטיילים לפני הנסיעה.",
      },
      {
        id: "tibet-trip",
        question: "איך בוחרים בין עוד יום בלהסה לנסיעה לאגם ימדרוק?",
        answer:
          "אם אתם אוהבים לשוטט בסמטאות ולהכיר מקום דרך האנשים שחיים בו, הייתי משאיר עוד יום ללהסה. אם הנוף הפתוח של הרמה הוא הסיבה שבגללה רציתם להגיע לטיבט, שווה לבדוק אם אפשר להקדיש יום לדרך אל האגם ולתצפיות.",
      },
      {
        id: "tibet-nepal",
        question: "אפשר לשלב את טיבט ונפאל באותו טיול?",
        answer:
          "אפשר לבדוק שילוב כזה. לפני שקובעים את סדר הביקור צריך לברר אילו דרכי כניסה פתוחות לתיירים בתאריכים שלכם, מה מאפשרים ההיתרים ואיך משתלבים זמני הנסיעה וההתאקלמות. אל תסתמכו על מעבר מסוים לפני שקיבלתם אישור.",
      },
    ],
    prompt:
      "ספרו לי אם אתם חושבים על להסה, על הדרך לאגם או על שילוב עם נפאל. נבדוק מה דורש תיאום מראש ומה אפשרי בזמן שיש לכם.",
    message: "היי אוהד, קראתי על טיבט באתר השביל הזה ואשמח לבדוק איתך מה אפשרי בתאריכים שלי.",
  },
};

// Only replace the original placeholder text. Preserve custom copy and saved removals.
const previous = {
  bhutan: {
    title: "הימלאיה בקצב אחר",
    lead: "בהוטן היא מדינה קטנה בהימלאיה המזרחית, שקטה ומסודרת, עם נוכחות בודהיסטית חזקה ומספר מבקרים מוגבל. מי שמגיע לשם מחפש בדרך כלל משהו אחר ממי שהולך לטרק ארוך בנפאל.",
    kicker: "בהוטן",
  },
  tibet: {
    title: "גובה, מרחב ואופק רחוק",
    lead: "טיבט היא בעיקר רמה גבוהה ופתוחה: מרחקים גדולים, אור חד, מנזרים ואזורים שהתכנון אליהם שונה לגמרי מטרק בנפאל. זו נסיעה שדורשת היערכות, ובדיוק בגלל זה שווה לתכנן אותה עם מי שמכיר.",
    kicker: "טיבט",
  },
};

function guideSlug(source: string | null) {
  if (source === "/destinations/bhutan") return "bhutan";
  if (source === "/destinations/tibet") return "tibet";
  return null;
}

export function destinationRow(row: LibraryRow) {
  const slug = row.kind === "destination" && guideSlug(row.source);
  if (!slug) return row;
  const old = previous[slug],
    guide = destinationGuides[slug];
  return {
    ...row,
    title: row.title === old.title ? guide.title : row.title,
    summary: row.summary === old.lead ? guide.lead : row.summary,
  };
}

export function includeDestinationGuide(doc: LibraryDoc, source: string | null): LibraryDoc {
  if (doc.fields["destinationGuideEdition"] || (doc.postKind && doc.postKind !== "destination"))
    return doc;
  const slug = guideSlug(source);
  if (!slug) return doc;
  const guide = destinationGuides[slug],
    old = previous[slug];
  return {
    ...doc,
    title: doc.title === old.title ? guide.title : doc.title,
    summary: doc.summary === old.lead && !doc.summaryRich?.length ? guide.lead : doc.summary,
    fields: {
      ...doc.fields,
      ...(doc.fields["kicker"] === old.kicker ? { kicker: guide.kicker } : {}),
      destinationGuideEdition: "1",
    },
    sections: doc.sections.length ? doc.sections : structuredClone(guide.sections),
    presentation: { faq: structuredClone(guide.faq), ...doc.presentation },
  };
}
