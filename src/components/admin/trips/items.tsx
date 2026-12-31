import { useState } from "react";
import {
  amount,
  resetQuantity,
  changeRoomCount,
  categories,
  cents,
  rateIndex,
  rateFor,
  reprice,
  units,
  upsertRate,
  usd,
  type Catalog,
  type Draft,
  type Item,
  type Product,
  type Rate,
  type Unit,
} from "@/lib/trips";
import type { SaveBook } from "./catalog";
export function Items({
  d,
  cat,
  save,
  patch,
  chosen,
}: {
  d: Draft;
  cat: Catalog;
  save: SaveBook;
  patch: (delta: Partial<Draft>) => void;
  chosen: boolean;
}) {
  const [manual, setManual] = useState(false);
  const [supplier, pick] = useState(""),
    [category, choose] = useState("Trek"),
    [product, select] = useState(""),
    [custom, text] = useState(""),
    [unit, setUnit] = useState<Unit>("person");
  const products = cat.products.filter(
    (p) =>
      p.category === category &&
      (!supplier || cat.rates.some((r) => r.product === p.code && r.supplier === supplier)),
  );
  const changeItem = (index: number, item: Item) =>
    patch({ items: d.items.map((x, i) => (i === index ? item : x)) });
  const suppliers = cat.suppliers.map((s) => (
    <option key={s.id} value={s.id}>
      {s.name}
    </option>
  ));
  const selected = products.find((p) => p.code === product);
  const prices = selected
    ? cat.suppliers.flatMap((s) => {
        if (supplier && supplier !== s.id) return [];
        const list = cat.rates.filter((rate) => rate.product === product && rate.supplier === s.id);
        return [...new Set(list.map((r) => r.unit))].map((u) => ({
          s,
          u,
          r:
            list.find((r) => r.unit === u && r.pax === d.pax) ??
            list.find((r) => r.unit === u && r.pax === 0),
        }));
      })
    : [];
  function add(vendor = supplier, billing?: Unit) {
    if (!selected && !custom.trim()) return;
    if (
      selected &&
      d.items.some((x) => x.product === product) &&
      !confirm("המוצר כבר במסלול. להוסיף אותו שוב?")
    )
      return;
    const usedUnit =
      billing ??
      (selected
        ? (cat.rates.find((x) => x.product === product && (!vendor || x.supplier === vendor))
            ?.unit ?? unit)
        : unit);
    const item: Item = {
      product: selected?.code || "",
      category: selected?.category ?? (category as Product["category"]),
      supplier: vendor,
      label: selected?.label || custom.trim(),
      title: "",
      qty: 1,
      unit: usedUnit,
      cost: null,
      sale: null,
      source: "",
    };
    patch({ items: [...d.items, reprice(item, cat, d.pax)] });
    select("");
    text("");
    setManual(false);
  }
  async function store(row: Item, index: number) {
    if (!row.supplier || row.cost == null || !d.pax) return;
    let product = cat.products.find(
      (x) => x.code === row.product || x.label.toLowerCase() === row.label.trim().toLowerCase(),
    );
    const fresh = !product;
    if (!product)
      product = {
        code: crypto.randomUUID(),
        label: row.label,
        days: "",
        category: row.category,
      };
    const rate: Rate = {
      product: product.code,
      pax: d.pax,
      unit: row.unit,
      supplier: row.supplier,
      cost: row.cost,
      state: "fixed",
      date: new Date().toISOString().slice(0, 10),
      source: "מתוך עסקה · " + d.title,
    };
    const old = cat.rates[rateIndex(cat.rates, rate)];
    const info = old
      ? "לעדכן את המחיר הקיים " + usd(old.cost) + " ל־" + usd(row.cost) + "?"
      : "לשמור במחירון בעלות " + usd(row.cost) + "?";
    if (
      !confirm(
        [
          product.label,
          categories[product.category],
          cat.suppliers.find((x) => x.id === row.supplier)?.name,
          d.pax + " מטיילים",
          units[row.unit],
        ].join(" · ") +
          "\n" +
          info,
      )
    )
      return;
    if (
      await save({
        ...cat,
        products: fresh ? [...cat.products, product] : cat.products,
        rates: upsertRate(cat.rates, rate),
      })
    ) {
      if (!chosen) changeItem(index, { ...row, product: product.code, source: rate.source });
    }
  }
  return (
    <section className="tw-panel">
      <div className="tw-row">
        <h3>{chosen ? "מחירי מכירה למטיילים" : "שירותים ועלויות"}</h3>
        {!chosen && (
          <button
            aria-pressed={manual}
            onClick={() => {
              setManual(!manual);
              select("");
              text("");
            }}
          >
            {manual ? "חזרה לבנק המוצרים" : "הזנת שירות ידנית"}
          </button>
        )}
      </div>
      {chosen && (
        <small>
          לכל שירות מוצג מחיר לפי יעד הרווחיות. אפשר להקליד מחיר אחר לכל הסעיף או למחוק את המספר כדי
          לחזור לחישוב האוטומטי.
        </small>
      )}
      {!chosen && (
        <>
          <div className="tw-grid">
            <label>
              סינון לפי ספק
              <select
                value={supplier}
                onChange={(e) => {
                  pick(e.target.value);
                  select("");
                }}
              >
                <option value="">כל הספקים</option>
                {suppliers}
              </select>
            </label>
            <label>
              קטגוריה
              <select
                value={category}
                onChange={(e) => {
                  choose(e.target.value);
                  select("");
                }}
              >
                {Object.entries(categories).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {!manual && (
              <label>
                מוצר
                <select value={selected?.code ?? ""} onChange={(e) => select(e.target.value)}>
                  <option value="">{products.length ? "בחירת מוצר" : "אין מוצר מתאים"}</option>
                  {products.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.label} {p.days && " · " + p.days + " ימים"}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {manual && (
              <>
                <label>
                  שם השירות לספק באנגלית
                  <input
                    value={custom}
                    onChange={(e) => text(e.target.value)}
                    placeholder="Manaslu Circuit"
                  />
                </label>
                <label>
                  יחידת חיוב
                  <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                    {Object.entries(units).map(([k, v]) => (
                      <option value={k} key={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {manual && (
              <button
                className="tw-main"
                disabled={!custom.trim() || d.items.length >= 150}
                onClick={() => add()}
              >
                הוספת שירות
              </button>
            )}
          </div>
          {selected && (
            <div className="tw-rates">
              <h4>
                <bdi>{selected.label}</bdi> ·{" "}
                {d.pax ? (d.pax === 1 ? "מטייל אחד" : d.pax + " מטיילים") : "טרם נבחר הרכב"}
              </h4>
              {prices.map(({ s, u, r }) => (
                <div key={s.id + u} className="tw-row">
                  <span>
                    <bdi>{s.name}</bdi>
                    <small>לפי {units[u]}</small>
                  </span>
                  <strong>
                    {!d.pax ? (
                      "השלימו מספר מטיילים"
                    ) : r?.state === "fixed" ? (
                      <bdi>{usd(r.cost)}</bdi>
                    ) : r?.state === "na" ? (
                      "לא זמין"
                    ) : (
                      "נדרש מחיר מהספק"
                    )}
                  </strong>
                  <button
                    className="tw-main"
                    disabled={r?.state === "na" || d.items.length >= 150}
                    onClick={() => add(s.id, u)}
                  >
                    הוספת שירות
                  </button>
                </div>
              ))}
              {!supplier && (
                <button disabled={d.items.length >= 150} onClick={() => add("")}>
                  הוספה בלי לבחור ספק
                </button>
              )}
            </div>
          )}
          {d.items.length >= 150 && <p role="alert">אפשר להוסיף עד 150 שירותים לעסקה.</p>}
          <small>
            {manual
              ? "כתבו את שם השירות באנגלית כפי שהוא יופיע בבקשת המחיר."
              : !products.length
                ? "אפשר לשנות קטגוריה, להסיר את סינון הספק או להזין שירות ידנית."
                : "בחרו מוצר להצגת מחיר לפי ההרכב. בדקו מה כלול לפני שמוסיפים הסעות, הדרכה או מסלול מורחב."}
          </small>
        </>
      )}
      {d.items.map((item, i) => (
        <article className="tw-item" key={i + "-" + item.label}>
          <div className="tw-row">
            <h4>
              {i + 1}. <bdi>{item.label}</bdi>
            </h4>
            {item.cost == null && (
              <span className="tw-phase is-draft">
                {item.source === "לא זמין" ? "לא זמין להרכב שנבחר" : "ממתין למחיר"}
              </span>
            )}
            {!chosen && (
              <button onClick={() => patch({ items: d.items.filter((_, j) => i !== j) })}>
                הסרת שירות
              </button>
            )}
          </div>
          <div className="tw-grid">
            {!chosen && (
              <>
                <label>
                  ספק לתמחור
                  <select
                    value={item.supplier}
                    onChange={(e) => {
                      const next = e.target.value,
                        available = cat.rates.filter(
                          (x) => x.product === item.product && x.supplier === next,
                        ),
                        u = available.some((x) => x.unit === item.unit)
                          ? item.unit
                          : (available[0]?.unit ?? item.unit);
                      const updated = u === item.unit ? item : resetQuantity(item, u);
                      changeItem(i, reprice({ ...updated, supplier: next }, cat, d.pax));
                    }}
                  >
                    <option value="">ממתינים להצעות</option>
                    {suppliers}
                  </select>
                </label>
                <label>
                  יחידה
                  <select
                    value={item.unit}
                    onChange={(e) =>
                      changeItem(
                        i,
                        reprice(resetQuantity(item, e.target.value as Unit), cat, d.pax),
                      )
                    }
                  >
                    {Object.entries(units).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                {item.unit === "roomNight" ? (
                  (["rooms", "nights"] as const).map((k) => (
                    <label key={k}>
                      {k === "rooms" ? "מספר חדרים" : "מספר לילות"}
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        step={1}
                        value={
                          (k === "rooms" ? (item.rooms ?? 1) : (item.nights ?? item.qty)) || ""
                        }
                        onChange={(e) =>
                          changeItem(i, changeRoomCount(item, k, Number(e.target.value)))
                        }
                      />
                    </label>
                  ))
                ) : (
                  <label>
                    {item.unit === "person"
                      ? "מספר מטיילים"
                      : item.unit === "vehicle"
                        ? "מספר רכבים"
                        : item.unit === "day" || item.unit === "guideDay"
                          ? "מספר ימים"
                          : "כמות"}
                    <input
                      type="number"
                      step={1}
                      min={1}
                      max={100000}
                      disabled={item.unit === "person"}
                      value={item.qty || ""}
                      onChange={(e) =>
                        changeItem(i, {
                          ...item,
                          qty: Math.min(100000, Math.max(0, Math.floor(Number(e.target.value)))),
                          sale: null,
                        })
                      }
                    />
                  </label>
                )}
                <label>
                  עלות ליחידה ($)
                  <input
                    type="number"
                    min={0}
                    step=".01"
                    defaultValue={item.cost == null ? "" : item.cost / 100}
                    key={item.supplier + "-" + item.unit + "-" + d.pax}
                    onChange={(e) =>
                      changeItem(i, { ...item, cost: cents(e.target.value), source: "הזנה ידנית" })
                    }
                  />
                </label>
              </>
            )}
            <label>
              שם השירות למטיילים
              <input
                value={item.title}
                placeholder={item.label}
                onChange={(e) => changeItem(i, { ...item, title: e.target.value })}
              />
            </label>
            {chosen && (
              <label>
                מחיר מכירה לסעיף ($)
                <input
                  type="number"
                  min="0"
                  step=".01"
                  placeholder={
                    d.margin === null
                      ? "יש לקבוע יעד רווחיות"
                      : String((amount({ ...item, sale: null }, d.margin) ?? 0) / 100)
                  }
                  defaultValue={item.sale === null ? "" : item.sale / 100}
                  onChange={(e) => changeItem(i, { ...item, sale: cents(e.target.value) })}
                />
              </label>
            )}
          </div>
          <div className="tw-row">
            <small>
              {chosen || item.source === "bid" ? "הצעת הספק" : <bdi>{item.source}</bdi>} ·{" "}
              {units[item.unit]} ·{" "}
              <bdi dir="ltr">
                {item.qty} × {usd(item.cost)} ={" "}
                {usd(item.cost === null || !item.qty ? null : item.cost * item.qty)}
              </bdi>
            </small>
            <strong>
              {item.sale != null ? "מחיר ידני" : "מכירה"} <bdi>{usd(amount(item, d.margin))}</bdi>
            </strong>
            {item.supplier &&
              item.cost != null &&
              d.pax &&
              rateFor(cat, item, d.pax)?.cost !== item.cost && (
                <button onClick={() => void store(item, i)}>שמירה במחירון</button>
              )}
          </div>
          {!chosen && item.source !== "הזנה ידנית" && rateFor(cat, item, d.pax)?.note && (
            <small className="tw-review tw-note">{rateFor(cat, item, d.pax)?.note}</small>
          )}
        </article>
      ))}
    </section>
  );
}
