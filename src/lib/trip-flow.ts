import { totals, type Draft, type Deal } from "./trips.ts";

export const sections = ["פרטי הטיול", "מסלול ולינה", "שירותים ותמחור", "בקשה לספקים"];
export function checkSections(doc: Draft, draft: boolean, picks: string[], days: number) {
  const missing: string[][] = [[], [], [], []];
  function requireAt(i: number, ok: unknown, label: string) {
    if (!ok) missing[i]!.push(label);
  }
  requireAt(0, doc.name.trim(), "שם המטיילים");
  requireAt(0, doc.dates.trim(), "תאריכי נסיעה");
  requireAt(
    0,
    doc.pax && Number.isInteger(doc.pax) && doc.pax <= 999 && doc.pax > 0,
    "מספר מטיילים",
  );
  if (doc.email.trim())
    requireAt(0, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doc.email.trim()), "כתובת מייל תקינה");
  if (draft) {
    doc.hotels.forEach((h, i) => {
      const fields = [
        !h.name.trim() && "שם",
        !h.city.trim() && "עיר",
        !/^[1-9]\d*$/.test(h.nights.trim()) && "מספר לילות",
        !h.stars.trim() && "רמת המלון",
        h.url && !/^https?:\/\/[^\s/]+/i.test(h.url) && "כתובת אתר תקינה",
      ].filter(Boolean);
      if (fields.length) missing[1]!.push("מלון " + (i + 1) + " (" + fields.join(", ") + ")");
    });
    requireAt(2, doc.items.length, "לפחות שירות אחד");
    doc.items.forEach((i, n) => {
      requireAt(2, i.qty > 0 && i.qty <= 100000, "כמות לשירות " + (n + 1));
      requireAt(2, i.source !== "לא זמין", "בחירת חלופה לשירות " + (n + 1));
    });
    requireAt(3, doc.request.trim(), "בקשה באנגלית לספק");
    requireAt(
      3,
      picks.length >= 1 && picks.length <= 25,
      picks.length ? "אפשר לבחור עד 25 ספקים" : "בחירת ספק אחד לפחות",
    );
  } else {
    requireAt(1, doc.title.trim(), "כותרת להצעה");
    requireAt(1, doc.itinerary.trim(), "מסלול למטיילים");
    requireAt(2, doc.margin !== null, "יעד רווחיות");
    if (doc.margin !== null) requireAt(2, (totals(doc).sale ?? 0) > 0, "מחיר מכירה סופי");
    requireAt(3, doc.terms.trim(), "תנאי תשלום וביטול");
    requireAt(3, Number.isInteger(days) && days >= 1 && days <= 90, "תוקף בין יום אחד ל־90 יום");
  }
  return missing;
}
export function nextStep(t: Deal) {
  const live = t.links.filter((l) => !l.revoked);
  const client = live.find((l) => !l.supplier);
  const selected = live.find((l) => l.id === t.chosen);
  if (t.phase === "closed") return "הטיפול הסתיים ללא הזמנה. אפשר לפתוח את העסקה מחדש.";
  if (t.phase === "won") return "שני הצדדים אישרו. העבירו לכל צד את אישור ההזמנה שלו.";
  if (selected?.response?.booking?.action === "changes" || client?.response?.action === "changes")
    return "התקבלה בקשת שינוי. קראו את ההערה וחזרו לעריכה כדי להכין גרסה חדשה לאישור.";
  if (t.phase === "request") {
    const quotes = live.filter((l) => l.token && l.response?.action === "quote").length;
    if (quotes)
      return (
        (quotes === 1 ? "התקבלה הצעה אחת" : "התקבלו " + quotes + " הצעות") +
        ". בדקו מה כלול לפני שתבחרו ספק."
      );
    if (live.some((l) => l.token && !l.response))
      return "העבירו לכל ספק את הקישור שלו. לחצו על ״בדיקת עדכונים״ כדי לראות תשובות.";
    return "אין הצעה זמינה לבחירה. אפשר לפנות לספק נוסף או לחזור לעריכה.";
  }
  if (client && !client.token && t.phase !== "booking")
    return "תוקף הקישור פג. חזרו לעריכה כדי להכין הצעה חדשה.";
  if (t.phase === "ready") return "ההצעה מוכנה. בחרו איך לשתף אותה עם המטיילים.";
  if (t.phase === "offered")
    return client?.delivery === "failed"
      ? "המייל לא נשלח. בדקו את הכתובת או שתפו את הקישור בהודעה."
      : "ממתינים לתשובת המטיילים. אפשר לבדוק עדכונים בלי לשלוח שוב.";
  if (t.phase === "booking") return "המטיילים אישרו. שלחו לספק הנבחר את הקישור שלו לאישור סופי.";
  if (t.phase === "chosen") return "בדקו את מחיר המכירה, את המסלול ואת התנאים לפני הפקת ההצעה.";
  return "הכינו בקשה לספקים. אפשר לבקש הצעת מחיר גם כשאין תעריף במחירון.";
}
