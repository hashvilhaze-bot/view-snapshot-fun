import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate";
import {
  categories,
  units,
  cents,
  rateIndex,
  upsertRate,
  type Catalog,
  type Product,
  type Rate,
  type Unit,
} from "./trips.ts";
import { splitSupplierRates, type Sheet } from "./trip-template.ts";
// Deliberately restricted to tabular rates. Do not execute formulas, follow external
// references, or infer a group size from merged notes in the supplier's workbook.
function parseXML(bytes: Uint8Array) {
  const xml = strFromU8(bytes);
  if (/<!DOCTYPE/i.test(xml)) throw Error("סוג הקובץ אינו נתמך.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw Error("מבנה האקסל לא תקין.");
  return doc;
}
function readSheet(bytes: Uint8Array, strings: string[]): Sheet {
  const doc = parseXML(bytes),
    rows: Sheet = [];
  for (const row of doc.querySelectorAll("sheetData row")) {
    const values: string[] = [];
    for (const c of row.querySelectorAll("c")) {
      const ref = /^([A-Z]{1,2})\d+$/.exec(c.getAttribute("r") || "")?.[1];
      if (!ref) continue;
      const col = Array.from(ref).reduce((n, v) => 26 * n + v.charCodeAt(0) - 64, 0) - 1;
      if (col > 120) continue;
      const raw = c.querySelector("v")?.textContent || "";
      values[col] = (
        c.querySelector("f")
          ? "[formula]"
          : c.getAttribute("t") === "s"
            ? strings[Number(raw)] || ""
            : c.querySelector("is")?.textContent || raw
      ).trim();
    }
    if (values.some(Boolean)) rows.push(values);
    if (rows.length > 1000) throw Error("אפשר לייבא עד 1,000 שורות בקובץ.");
  }
  return rows;
}
export type ImportRow = {
  key: string;
  product: Product;
  rate: Rate | null;
  old: Rate | undefined;
  reason: string;
  chosen: boolean;
  manual: boolean;
  candidate: Rate;
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[\s–—-]+/g, " ");
export async function readRates(file: File, cat: Catalog, supplier: string) {
  if (!file.name.toLowerCase().endsWith(".xlsx") || file.size > 3000000)
    throw Error("בחרו קובץ xlsx עד 3 מגה.");
  let budget = 8_000_000;
  const zip = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(meta) {
      if (!/^xl\/(sharedStrings|worksheets\/sheet[12])\.xml$/.test(meta.name)) return false;
      budget -= meta.originalSize;
      if (budget < 0) throw Error("הגיליון גדול מדי.");
      return true;
    },
  });
  const strings = zip["xl/sharedStrings.xml"]
    ? Array.from(
        parseXML(zip["xl/sharedStrings.xml"]).querySelectorAll("si"),
        (s) => s.textContent || "",
      )
    : [];
  const sheet = zip["xl/worksheets/sheet1.xml"];
  if (!sheet) throw Error("גיליון המחירים חסר.");
  const extras = zip["xl/worksheets/sheet2.xml"];
  return reviewSheets(
    readSheet(sheet, strings),
    extras ? readSheet(extras, strings) : [],
    cat,
    supplier,
    file.name,
  );
}
export function reviewSheets(
  first: Sheet,
  second: Sheet,
  cat: Catalog,
  supplier: string,
  filename: string,
) {
  const split = splitSupplierRates(first, second) ?? splitSupplierRates(second, first);
  const rows = split?.table ?? first;
  const header = rows.findIndex((x) => x[0] === "Category" && x[1]?.startsWith("Product"));
  if (header === -1) throw Error("הכותרות אינן תואמות לתבנית המחירון.");
  const keys = rows[header]!;
  if (
    (!split && keys.some((s) => /^website\b/i.test(s))) ||
    keys.filter((s) => s === "Any pax").length > 1
  )
    throw Error("בדקו את עמודות מחיר הספק לפני הייבוא.");
  const codeCol = keys.indexOf("Code"),
    unitCol = keys.indexOf("Unit"),
    general = keys.indexOf("Any pax");
  const columns = keys.flatMap((name, i) =>
    /^\d+ pax$/i.test(name) && Number.parseInt(name) > 0 && Number.parseInt(name) < 1000 ? [i] : [],
  );
  if (!columns.length || new Set(columns.map((i) => parseInt(keys[i]!))).size !== columns.length)
    throw Error("עמודות מספר המטיילים חסרות או כפולות.");
  const result: ImportRow[] = [],
    seen = new Map<string, ImportRow>();
  const labels = new Map(cat.products.map((p) => [norm(p.label), p]));
  for (const x of rows.slice(header + 1)) {
    const meta = split?.meta.get(x);
    let label = x[1];
    const category = x[0] as Product["category"];
    if (!label) continue;
    // A website package length must never overwrite a confirmed itinerary.
    if (
      split &&
      category === "Trek" &&
      (labels.get(norm(label))?.days || labels.has(norm(label + " (trek only)")))
    )
      label += " (trek only)";
    const code = x[codeCol] || "",
      existing = code ? cat.products.find((p) => p.code === code) : labels.get(norm(label));
    const product = existing ?? {
      label,
      category,
      days: x[2] || "",
      code: code || crypto.randomUUID(),
    };
    const unit = (x[unitCol] || (category === "Trek" ? "person" : "")) as Unit;
    const issue = !Object.hasOwn(categories, category)
      ? "קטגוריה לא מוכרת"
      : code && !existing
        ? "קוד לא מוכר. יש לשייך ידנית"
        : existing &&
            (norm(existing.label) !== norm(label) ||
              category !== existing.category ||
              existing.days !== (x[2] || ""))
          ? "בדקו שינוי בשם או במשך המוצר"
          : !Object.hasOwn(units, unit)
            ? "יש לברר את יחידת החיוב"
            : "";
    if (!issue) labels.set(norm(label), product);
    let previous: number | null = null;
    for (const i of [...columns, general]) {
      const raw = x[i];
      if (!raw) continue;
      const pax = i === general ? 0 : Number.parseInt(keys[i]!);
      const state = /^on request$/i.test(raw) ? "request" : /^N\/A$/i.test(raw) ? "na" : "fixed";
      const cost = cents(raw.replace(/^\$\s*/, ""));
      const invalid = state === "fixed" && cost === null;
      const rate: Rate = {
        product: product.code,
        supplier,
        unit,
        pax,
        cost,
        state,
        source: filename,
        ...(meta?.note ? { note: meta.note } : {}),
        date: new Date().toISOString().slice(0, 10),
      };
      const old = cat.rates[rateIndex(cat.rates, rate)];
      const same =
        old?.state === state && old.cost === cost && (!meta || (old.note ?? "") === meta.note);
      const key = JSON.stringify([product.code, unit, pax]);
      const rising =
        unit === "person" && pax > 0 && previous != null && cost != null && cost > previous;
      if (cost != null) previous = cost;
      const conflict = seen.get(key);
      if (conflict) {
        conflict.reason = "כפילות בקובץ";
        conflict.rate = null;
        conflict.chosen = false;
      }
      const reason = conflict
        ? "כפילות בקובץ"
        : invalid
          ? raw
          : issue
            ? issue + " · " + raw
            : same
              ? "ללא שינוי"
              : meta?.fromNote
                ? "מחיר מההערות. סמנו רק אם התעריף היומי תקף לכל הרכב"
                : rising
                  ? "מחיר גבוה מההרכב הקודם"
                  : !existing
                    ? "מוצר חדש, דרוש אישור"
                    : old
                      ? "מחיר השתנה"
                      : "תעריף חדש";
      const entry = {
        key: String(result.length),
        product,
        candidate: rate,
        manual: !!meta?.fromNote || rising,
        rate: issue || invalid || same || conflict ? null : rate,
        old,
        reason,
        chosen: false,
      };
      seen.set(key, entry);
      result.push(entry);
    }
  }
  return { rows: result, details: split ? [] : second, missing: split?.missing ?? null };
}
export function mergeRates(cat: Catalog, list: ImportRow[], missing: string[] | null = null) {
  const products = [...cat.products];
  let rates = cat.rates;
  for (const { chosen, product, rate } of list) {
    if (!chosen || !rate) continue;
    if (!products.some((p) => p.code === product.code)) products.push(product);
    rates = upsertRate(rates, rate);
  }
  const first = list.find((r) => r.chosen && r.rate)?.rate;
  if (!first || !missing) return { ...cat, products, rates };
  const skipped = list
    .filter((r) => !r.chosen && r.reason !== "ללא שינוי")
    .map((r) =>
      [r.product.label, r.candidate.pax ? r.candidate.pax + " pax" : r.candidate.note, r.reason]
        .filter(Boolean)
        .join(" · "),
    );
  const lastImport = { file: first.source, date: first.date, missing, skipped };
  return {
    ...cat,
    products,
    rates,
    suppliers: cat.suppliers.map((s) => (s.id === first.supplier ? { ...s, lastImport } : s)),
  };
}
export function exportBook(cat: Catalog, supplier: string) {
  const rates = cat.rates.filter((r) => r.supplier === supplier);
  const counts = [...new Set([1, 2, 4, 6, 8, 10, ...rates.map((r) => r.pax).filter(Boolean)])].sort(
    (a, b) => a - b,
  );
  const rows: (number | string)[][] = [
    ["B2B net rates in USD"],
    [
      "Use a separate row per unit. Leave a rate blank to keep it unchanged. Use On Request or N/A as needed.",
    ],
    [
      "Category",
      "Product / Service",
      "Days",
      ...counts.map((x) => x + " pax"),
      "Any pax",
      "Unit",
      "Code",
    ],
  ];
  for (const p of cat.products) {
    const matching = rates.filter((r) => r.product === p.code);
    for (const u of new Set(matching.map((r) => r.unit))) {
      rows.push([
        p.category,
        p.label,
        p.days,
        ...[...counts, 0].map((n) => {
          const r = matching.find((r) => r.pax === n && r.unit === u);
          return !r
            ? ""
            : r.state === "request"
              ? "On Request"
              : r.state === "na"
                ? "N/A"
                : r.cost == null
                  ? ""
                  : r.cost / 100;
        }),
        u,
        p.code,
      ]);
    }
  }
  const esc = (t: string) =>
    t
      .split("")
      .filter((c) => c.charCodeAt(0) >= 32 || ["\t", "\n", "\r"].includes(c))
      .join("")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  function col(n: number): string {
    return (n >= 26 ? col(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
  }
  const data = rows
    .map(
      (r, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        r
          .map(
            (v, j) =>
              '<c r="' +
              col(j) +
              (i + 1) +
              '"' +
              (typeof v === "number"
                ? "><v>" + v + "</v></c>"
                : ' t="inlineStr"><is><t>' + esc(v) + "</t></is></c>"),
          )
          .join("") +
        "</row>",
    )
    .join("");
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const relationship = (target: string, type: string) =>
    strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
        rel +
        "/" +
        type +
        '" Target="' +
        target +
        '"/></Relationships>',
    );
  const uri = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const file = zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    "_rels/.rels": relationship("xl/workbook.xml", "officeDocument"),
    "xl/workbook.xml": strToU8(
      '<workbook xmlns="' +
        uri +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="B2B Prices" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    "xl/_rels/workbook.xml.rels": relationship("worksheets/sheet1.xml", "worksheet"),
    "xl/worksheets/sheet1.xml": strToU8(
      '<worksheet xmlns="' +
        uri +
        '"><cols><col min="1" max="1" width="17" customWidth="1"/><col min="2" max="2" width="42" customWidth="1"/><col min="3" max="' +
        (counts.length + 5) +
        '" width="15" customWidth="1"/><col min="' +
        (counts.length + 6) +
        '" max="' +
        (counts.length + 6) +
        '" width="41" customWidth="1"/></cols><sheetData>' +
        data +
        "</sheetData></worksheet>",
    ),
  });
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(file)], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = (cat.suppliers.find((s) => s.id === supplier)?.name || "Supplier") + "-B2B.xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
