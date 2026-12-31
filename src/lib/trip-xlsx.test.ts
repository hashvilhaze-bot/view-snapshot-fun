import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewSheets, mergeRates } from "./trip-xlsx.ts";
import type { Catalog } from "./trips.ts";

const book: Catalog = {
  suppliers: [
    { id: "one", name: "A", email: "" },
    { id: "two", name: "B", email: "" },
  ],
  products: [
    { code: "a", label: "Ridge", days: "", category: "Trek" },
    { code: "b", label: "Lake", days: "8", category: "Trek" },
  ],
  rates: [
    {
      product: "a",
      supplier: "one",
      unit: "person",
      pax: 2,
      cost: 15000,
      source: "Test",
      date: "2026-01-01",
      state: "fixed",
    },
  ],
  margin: 20,
};
const trekking = [
  ["Reference only. B2B: trek-only rates, USD per person."],
  ["", "", "WEBSITE • FULL PACKAGE (REFERENCE)", "", "B2B • TREK ONLY (SUPPLIER INPUT)"],
  ["Trek", "Website days", "1 pax", "2 pax", "1 pax", "2 pax", "Notes / scope"],
  ["Ridge", "10", "400", "320", "", "99", "3 pax: $400"],
  ["Lake", "10", "555", "222", "120", "100", "confirm permits"],
  ["Without quote", "7", "100", "99", "", "", ""],
];
const services = [
  ["Prices in USD"],
  ["Service", "Location / details", "Pricing unit", "1 pax", "4 pax", "Notes / inclusions"],
  ["Hotel", "Valley", "Per room/night", "31", "41", "Homestay"],
  ["Airport transfer", "Valley", "Per vehicle", "6", "15", "Shuttle"],
  ["Guide only", "Trekking", "Per day", "", "", "USD 42 Per Day"],
  ["Porter only", "Trekking", "Per day", "", "", "From USD 30 Per Day"],
  ["Walk", "Somewhere", "Confirm", "60", "", "no unit"],
];
const inspect = (data = book) => reviewSheets(trekking, services, data, "two", "supplier.xlsx");
function save(data: Catalog) {
  const { rows, missing } = inspect(data);
  return mergeRates(
    data,
    rows.map((r) => ({ ...r, chosen: !!r.rate && !r.manual })),
    missing,
  );
}
test("read only the B2B block, preserve confirmed durations and never infer missing group rates", () => {
  const { rows, missing } = inspect();
  assert.deepEqual(missing, ["Without quote", "Porter only · Trekking"]);
  const trips = rows.filter((r) => r.product.category === "Trek");
  assert.deepEqual(
    trips.map((r) => [r.rate?.pax, r.rate?.cost]),
    [
      [2, 9900],
      [1, 12000],
      [2, 10000],
    ],
  );
  assert.equal(trips[0]?.product.code, "a");
  assert.notEqual(trips[1]?.product.code, "b");
  assert.equal(trips[1]?.product.days, "");
  assert.match(trips[1]?.rate?.note ?? "", /confirm permits/);
});
test("use the services' own group headers and units, with separate review of explicit daily rates", () => {
  const { rows } = reviewSheets(services, trekking, book, "two", "supplier.xlsx");
  assert.deepEqual(
    rows.slice(3, 7).map((r) => [r.rate?.unit, r.rate?.pax, r.rate?.cost, r.manual]),
    [
      ["roomNight", 1, 3100, false],
      ["roomNight", 4, 4100, false],
      ["vehicle", 1, 600, false],
      ["vehicle", 4, 1500, false],
    ],
  );
  assert.equal(rows[7]?.rate?.cost, 4200);
  assert.equal(rows[7]?.rate?.unit, "guideDay");
  assert.equal(rows[7]?.manual, true);
  assert.equal(rows[8]?.rate, null);
});
test("isolate suppliers, preserve blank tiers on refresh and prevent duplicate products and rates", () => {
  const next = save(book);
  assert.deepEqual(next.rates[0], book.rates[0]);
  assert.equal(next.rates.length, 8);
  assert.equal(next.suppliers[1]?.lastImport?.skipped.length, 2);
  assert.equal(next.suppliers[0]?.lastImport, undefined);
  assert.equal(inspect(next).rows.filter((r) => r.rate && !r.manual).length, 0);
  assert.deepEqual(save(next), next);
  const partial = structuredClone(trekking);
  partial[3]![5] = "";
  partial[4]![5] = "98";
  const { rows, missing } = reviewSheets(partial, services, next, "two", "updated.xlsx");
  const merged = mergeRates(
    next,
    rows.map((r) => ({ ...r, chosen: !!r.rate && !r.manual })),
    missing,
  );
  assert.equal(merged.rates.find((r) => r.supplier === "two" && r.product === "a")?.cost, 9900);
  assert.equal(merged.rates.filter((r) => r.cost === 9800).length, 1);
  assert.equal(merged.rates.length, next.rates.length);
});
test("reject ambiguous or missing supplier columns and invalid service headers", () => {
  const broken = structuredClone(trekking);
  broken[1]![4] = "";
  assert.throws(() => reviewSheets(broken, services, book, "two", "in.xlsx"));
  const repeated = structuredClone(trekking);
  repeated[2]![5] = "1 pax";
  assert.throws(() => reviewSheets(repeated, services, book, "two", "in.xlsx"));
  assert.throws(() => reviewSheets(trekking, [["unexpected"]], book, "two", "in.xlsx"));
});
test("the original single table format retains its separate supplier notes and blocks conflicts", () => {
  const single = [
    ["Category", "Product / Service", "Days", "1 pax", "2 pax"],
    ["Trek", "Ridge", "", "121", "150"],
  ];
  const details = [["Notes"]];
  const result = reviewSheets(single, details, book, "one", "a.xlsx");
  assert.equal(result.missing, null);
  assert.equal(result.rows[0]?.rate?.cost, 12100);
  assert.equal(result.rows[1]?.rate, null);
  assert.deepEqual(result.details, details);
  const dup = reviewSheets([...single, single[1]!], details, book, "one", "a.xlsx");
  assert.ok(dup.rows.every((r) => !r.rate));
});
