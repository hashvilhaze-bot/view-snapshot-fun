import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSections, nextStep } from "./trip-flow.ts";
import {
  changeRoomCount,
  resetQuantity,
  totals,
  type Draft,
  type Item,
  type Deal,
} from "./trips.ts";

const stay: Item = {
  label: "Hotel",
  category: "Hotel",
  unit: "roomNight",
  qty: 3,
  title: "",
  product: "hotel",
  supplier: "company",
  cost: 6000,
  source: "fixture",
  sale: 20000,
};
const draft: Draft = {
  name: "Example",
  email: "",
  phone: "",
  notes: "",
  dates: "October",
  pax: 2,
  title: "",
  itinerary: "",
  request: "Please quote",
  terms: "",
  details: false,
  hotels: [],
  margin: 20,
  items: [{ ...stay, cost: null, sale: null }],
};
test("Room counts preserve earlier nights, reset manual sales and multiply only once", () => {
  const twoRooms = changeRoomCount(stay, "rooms", 2);
  assert.equal(twoRooms.qty, 6);
  assert.equal(twoRooms.sale, null);
  assert.equal(totals({ items: [twoRooms], margin: 20 }).sale, 45000);
  assert.equal(changeRoomCount(twoRooms, "nights", 4).qty, 8);
  const changed = resetQuantity(twoRooms, "group");
  assert.equal(changed.qty, 1);
  assert.ok(!("nights" in changed || "rooms" in changed));
  assert.equal(stay.sale, 20000);
});
test("A supplier can price an unknown service, unavailable services require a replacement", () => {
  assert.deepEqual(checkSections(draft, true, ["a"], 14), [[], [], [], []]);
  assert.equal(
    checkSections({ ...draft, items: [{ ...stay, source: "לא זמין" }] }, true, ["a"], 14)[2]
      ?.length,
    1,
  );
  assert.equal(checkSections(draft, true, [], 14)[3]?.length, 1);
});
test("Incomplete traveler, lodging and quantity fields point to the right part of the draft", () => {
  const missing = checkSections(
    {
      ...draft,
      pax: null,
      hotels: [{ name: "", city: "", stars: "", url: "", rating: "", nights: "0" }],
      items: [changeRoomCount(stay, "nights", 0)],
    },
    true,
    ["a"],
    14,
  );
  assert.deepEqual(
    missing.map((s) => s.length),
    [1, 1, 1, 0],
  );
});
test("Client proposals need an itinerary, totals, terms and a valid duration", () => {
  assert.deepEqual(
    checkSections(draft, false, [], 91).map((s) => s.length),
    [0, 2, 1, 2],
  );
  assert.deepEqual(
    checkSections(
      { ...draft, title: "Trip", itinerary: "Day 1", terms: "Conditions", items: [stay] },
      false,
      [],
      14,
    ),
    [[], [], [], []],
  );
});
test("Booking guidance distinguishes waiting for supplier from completed", () => {
  const t: Deal = {
    id: 1,
    lead: "fixture",
    doc: draft,
    phase: "booking",
    rev: 1,
    chosen: null,
    links: [],
    history: [],
  };
  assert.match(nextStep(t), /שלחו לספק/);
  assert.match(nextStep({ ...t, phase: "won" }), /שני הצדדים אישרו/);
});
