import assert from "node:assert/strict";
import { test } from "node:test";
import {
  amount,
  cents,
  reprice,
  totals,
  upsertRate,
  type Catalog,
  type Item,
  type Rate,
} from "./trips.ts";
const item: Item = {
  label: "Sample",
  title: "",
  product: "trek",
  category: "Trek",
  supplier: "A",
  unit: "person",
  qty: 2,
  cost: 135000,
  sale: null,
  source: "example",
};
const rate: Rate = {
  product: "trek",
  supplier: "A",
  unit: "person",
  pax: 2,
  cost: 135000,
  state: "fixed",
  date: "2026-12-01",
  source: "fixture",
};
const book: Catalog = {
  suppliers: [],
  products: [],
  margin: 20,
  rates: [rate, { ...rate, supplier: "B", cost: 10000 }, { ...rate, pax: 10, cost: 115000 }],
};
test("calculate margin against selling price, including a manual line override", () => {
  assert.equal(amount({ ...item, qty: 1, cost: 10000 }, 20), 12500);
  assert.deepEqual(totals({ items: [item], margin: 20 }), {
    cost: 270000,
    sale: 337500,
    profit: 67500,
    margin: "20%",
  });
  assert.equal(totals({ items: [{ ...item, sale: 300000 }], margin: 20 }).margin, "10%");
  assert.equal(amount({ ...item, cost: 1, qty: 2 }, 20), 3);
  for (const margin of [null, 100, -1, 99.9999, NaN]) assert.equal(amount(item, margin), null);
});
test("never copy the nearest group, a different supplier or an outdated manual price", () => {
  const third = reprice({ ...item, sale: 99999 }, book, 3);
  assert.equal(third.cost, null);
  assert.equal(third.qty, 3);
  assert.equal(third.sale, null);
  assert.equal(totals({ items: [third, item], margin: 20 }).sale, null);
  assert.equal(reprice(item, book, 10).cost, 115000);
  assert.equal(reprice({ ...item, supplier: "B" }, book, 2).cost, 10000);
  assert.equal(reprice({ ...item, unit: "day", qty: 1 }, book, 2).cost, null);
});
test("only an explicit all-group rate can cover a missing size, and a specific hold wins", () => {
  const rates = upsertRate(book.rates, { ...rate, pax: 0, cost: 500 });
  assert.equal(reprice(item, { ...book, rates }, 3).cost, 500);
  for (const state of ["request", "na"] as const) {
    const hold = upsertRate(rates, { ...rate, pax: 3, cost: null, state });
    assert.equal(reprice(item, { ...book, rates: hold }, 3).cost, null);
  }
});
test("importing twice updates only the same supplier, unit, product and group", () => {
  const changed = { ...rate, cost: 123 };
  const next = upsertRate(upsertRate(book.rates, changed), changed);
  assert.equal(next.length, book.rates.length);
  assert.equal(next[0]?.cost, 123);
  assert.equal(next[1]?.cost, 10000);
  assert.equal(item.cost, 135000);
  assert.equal(rate.cost, 135000);
  assert.equal(upsertRate(next, { ...rate, unit: "day" }).length, 4);
});
test("do not silently coerce free text, blank cells or estimates to a rate", () => {
  for (const value of ["", " ", "$20-$30", "N/A", "On Request", "-20", "1e3", "10.132", "from 12"])
    assert.equal(cents(value), null);
  assert.equal(cents("0"), 0);
  assert.equal(cents("19.95"), 1995);
});
