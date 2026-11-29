import { INTEREST_TAGS } from "@/lib/catalog";
import { EXPERIENCE_OPTIONS, FITNESS_OPTIONS, PACE_OPTIONS, TIME_OPTIONS } from "@/lib/match";
const questions: Record<string, string> = {
  time: "כמה זמן יש לכם לטיול?",
  pace: "באיזה קצב אתם רוצים לטייל?",
  interests: "מה מעניין אתכם? אפשר לבחור כמה",
  fitness: "איך אתם מגדירים את הכושר שלכם?",
  trekExperience: "מה הניסיון שלכם בטרקים?",
};
export function interfaceLabels(path: string): Record<string, string> {
  if (path === "/quote")
    return {
      "label.dates": "תאריכים או תקופה",
      "label.travelers": "מספר נוסעים",
      "label.name": "שם (חובה)",
      "label.phone": "טלפון (חובה)",
      "label.note": "משהו שכדאי שנדע",
      "label.email": "אימייל",
      "hint.dates": "אוקטובר, או תאריכים מדויקים",
      "hint.travelers": "2",
      "hint.note": "ניסיון קודם, מגבלות, מה חשוב לכם שיהיה בטיול",
      submit: "שלחו בקשה להצעה",
    };
  if (path === "/match")
    return {
      ...questions,
      next: "להמשיך",
      ...Object.fromEntries(
        [
          ...TIME_OPTIONS,
          ...PACE_OPTIONS,
          ...INTEREST_TAGS,
          ...FITNESS_OPTIONS,
          ...EXPERIENCE_OPTIONS,
        ].map((x) => ["option." + x, x]),
      ),
    };
  return {};
}
