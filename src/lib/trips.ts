// Money at rest and on the wire is integer USD cents. Quantity is independent of the pricing bracket.
export const categories = {
  Trek: "טרקים",
  Tour: "סיורי יום",
  Hotel: "מלונות",
  Transfer: "הסעות",
  Experience: "אטרקציות",
  Guiding: "הדרכה",
  Extra: "תוספות",
};
export const units = {
  person: "אדם",
  roomNight: "חדר ללילה",
  day: "יום",
  vehicle: "רכב",
  group: "קבוצה",
  guideDay: "יום הדרכה",
  other: "יחידה",
};
export const phases = {
  draft: "הכנת מסלול",
  request: "השוואת ספקים",
  chosen: "תמחור למטיילים",
  ready: "הצעה מוכנה",
  offered: "הצעה נשלחה",
  booking: "ממתינים לאישור הספק",
  won: "הזמנה מאושרת",
  closed: "ללא עסקה",
};
export type Supplier = {
  id: string;
  name: string;
  email: string;
  lastImport?: { file: string; date: string; missing: string[]; skipped: string[] };
};
export type Product = {
  code: string;
  label: string;
  category: keyof typeof categories;
  days: string;
};
export type Unit = keyof typeof units;
export type Rate = {
  product: string;
  supplier: string;
  unit: Unit;
  pax: number;
  cost: number | null;
  source: string;
  note?: string;
  date: string;
  state: "fixed" | "request" | "na";
};
export type Catalog = {
  suppliers: Supplier[];
  products: Product[];
  rates: Rate[];
  margin: number | null;
};
export type Book = { rev: number; data: Catalog };
export type Item = {
  category: Product["category"];
  product: string;
  supplier: string;
  label: string;
  title: string;
  unit: Unit;
  qty: number;
  rooms?: number;
  nights?: number;
  source: string;
  cost: number | null;
  sale: number | null;
};
export type Hotel = {
  name: string;
  city: string;
  nights: string;
  stars: string;
  url: string;
  rating: string;
};
export type Draft = {
  vendorDates?: string;
  picks?: string[];
  validity?: number;
  name: string;
  email: string;
  phone: string;
  notes: string;
  dates: string;
  pax: number | null;
  title: string;
  itinerary: string;
  request: string;
  terms: string;
  details: boolean;
  hotels: Hotel[];
  margin: number | null;
  items: Item[];
};
export type Phase = keyof typeof phases;
export type Summary = Pick<Draft, "name" | "title" | "pax" | "dates"> & {
  id: number;
  phase: Phase;
  lead: string;
  updated: string;
};
export type Answer = {
  action: string;
  note: string;
  costs?: number[];
  booking?: { action: string; note: string };
};
export type SharedLine = {
  name: string;
  qty: number;
  unit: Unit;
  cost: number | null;
  amount: number;
};
export type TripFile = {
  kind: "supplier" | "client";
  id: number;
  phase: Phase;
  name: string;
  title: string;
  dates: string;
  itinerary: string;
  hotels: Hotel[];
  pax: number;
  lines: SharedLine[];
  terms: string;
  total: number;
  response: Answer | null;
  expires: string;
  confirmed: string | null;
};
export type Share = {
  id: string;
  supplier: string | null;
  token: string | null;
  recipient: string;
  issued_at: string;
  expires: string;
  revoked: boolean;
  response: Answer | null;
  view_data: TripFile;
  delivery: string | null;
  mail_phase: Phase | null;
};
export type Deal = {
  id: number;
  lead: string;
  phase: Phase;
  rev: number;
  doc: Draft;
  links: Share[];
  chosen: string | null;
  history: { rev: number; event: string; actor: string; saved_at: string; phase: Phase }[];
};
export function usd(cents: number | null | undefined) {
  return cents == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: cents % 100 ? 2 : 0,
      }).format(cents / 100);
}
export function cents(s: string) {
  return /^\d{1,7}(\.\d{0,2})?$/.test(s.trim()) ? Math.round(Number(s) * 100) : null;
}
export function upsertRate(list: Rate[], row: Rate) {
  const i = rateIndex(list, row);
  if (i === -1) return [...list, row];
  return list.map((x, j) => (i === j ? row : x));
}
export function rateIndex(list: Rate[], row: Pick<Rate, "supplier" | "product" | "unit" | "pax">) {
  return list.findIndex(
    (x) =>
      x.supplier === row.supplier &&
      x.product === row.product &&
      x.pax === row.pax &&
      x.unit === row.unit,
  );
}
export function rateFor(book: Catalog, item: Item, pax: number | null) {
  if (!pax) return;
  const rates = book.rates.filter(
    (r) => r.product === item.product && r.supplier === item.supplier && r.unit === item.unit,
  );
  return rates.find((r) => r.pax === pax) ?? rates.find((r) => r.pax === 0);
}
export function reprice(item: Item, book: Catalog, pax: number | null): Item {
  const rate = rateFor(book, item, pax);
  return {
    ...item,
    qty: item.unit === "person" ? (pax ?? 0) : item.qty,
    sale: null,
    cost: rate?.state === "fixed" ? rate.cost : null,
    source:
      rate?.state === "fixed"
        ? rate.source + " · " + rate.date
        : rate?.state === "na"
          ? "לא זמין"
          : "נדרש מחיר מהספק",
  };
}
export function resetQuantity(item: Item, unit: Unit): Item {
  const next = { ...item, unit, qty: 1, sale: null };
  delete next.rooms;
  delete next.nights;
  return next;
}
export function changeRoomCount(item: Item, key: "rooms" | "nights", count: number): Item {
  const next = {
    rooms: item.rooms ?? 1,
    nights: item.nights ?? item.qty,
    [key]: Math.min(1000, Math.max(0, Math.floor(count))),
  };
  return { ...item, ...next, qty: next.rooms * next.nights, sale: null };
}
export function amount(item: Item, margin: number | null) {
  if (
    item.cost === null ||
    !item.qty ||
    margin === null ||
    !Number.isFinite(margin) ||
    margin < 0 ||
    margin > 99.99 ||
    !Number.isSafeInteger(item.qty) ||
    !Number.isSafeInteger(item.cost)
  )
    return null;
  if (item.sale !== null) return item.sale;
  // Round once, on the entire line, using basis points for the margin.
  const divisor = BigInt(10000 - Math.round(margin * 100));
  const price = Number((BigInt(item.cost) * BigInt(item.qty) * 10000n + divisor / 2n) / divisor);
  return price <= 900000000000 ? price : null;
}
export function totals(d: Pick<Draft, "items" | "margin">) {
  const invalid = !d.items.length || d.items.some((i) => i.cost == null || !i.qty);
  const cost = invalid ? null : d.items.reduce((s, i) => s + i.cost! * i.qty, 0);
  const prices = d.items.map((i) => amount(i, d.margin));
  const sale =
    invalid || prices.some((x) => x == null) ? null : prices.reduce<number>((s, x) => s + x!, 0);
  const profit = sale == null || cost == null ? null : sale - cost;
  return {
    cost,
    sale,
    profit,
    margin:
      profit != null && sale ? ((profit * 100) / sale).toFixed(2).replace(/\.00$/, "") + "%" : "—",
  };
}
export function quoteTotal(s: Share) {
  return (
    s.response?.costs?.reduce((sum, cost, i) => sum + cost * s.view_data.lines[i]!.qty, 0) ?? null
  );
}
export function tripError(e: unknown) {
  const code = e && typeof e === "object" && "code" in e ? e.code : "";
  if (code === "40001") return "הנתונים השתנו מאז שפתחתם את המסך. רעננו לפני שתמשיכו.";
  if (code === "42501") return "לחשבון הזה אין גישה לעסקאות ולמחירונים.";
  if (code === "P0002")
    return "הפרטים אינם זמינים. בשליחת מייל בדקו גם את כתובת הנמען וחיבור המייל.";
  if (code === "23505") return "הפריט הזה כבר קיים. רעננו את הנתונים.";
  if (code === "PGRST202") return "ניהול העסקאות עדיין לא הופעל בבסיס הנתונים הזה.";
  return "הפעולה לא הושלמה. בדקו את פרטי העסקה ונסו שוב.";
}
