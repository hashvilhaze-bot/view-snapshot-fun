import { useState } from "react";
import {
  amount,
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
  function add() {
    if (!selected && !custom.trim()) return;
    if (
      selected &&
      d.items.some((x) => x.product === product) &&
      !confirm("המוצר כבר במסלול. להוסיף אותו שוב?")
    )
      return;
    const usedUnit = selected
      ? (cat.rates.find((x) => x.product === product && (!supplier || x.supplier === supplier))
          ?.unit ?? unit)
      : unit;
    const item: Item = {
      product: selected?.code || "",
      category: selected?.category ?? (category as Product["category"]),
      supplier,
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
      <h3>{chosen ? "מחירי מכירה למטיילים" : "שירותים ועלויות"}</h3>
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
            <label>
              מוצר
              <select value={selected?.code ?? ""} onChange={(e) => select(e.target.value)}>
                <option value="">הזנת שירות חדש</option>
                {products.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label} {p.days && " · " + p.days + " ימים"}
                  </option>
                ))}
              </select>
            </label>
            {!selected && (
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
            <button className="tw-main" disabled={!selected && !custom.trim()} onClick={add}>
              הוספת שירות
            </button>
          </div>
          <small>
            אפשר להתחיל מספק או לבחור ספק בנפרד בכל שירות. ודאו שהמחיר של מסלול מורחב כולל את המסלול
            הבסיסי לפני הוספה.
          </small>
        </>
      )}
      {d.items.map((item, i) => (
        <article className="tw-item" key={i + "-" + item.label}>
          <div className="tw-row">
            <h4>
              {i + 1}. <bdi>{item.label}</bdi>
            </h4>
            {!chosen && (
              <button onClick={() => patch({ items: d.items.filter((_, j) => i !== j) })}>
                הסרה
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
                        u =
                          cat.rates.find((x) => x.product === item.product && x.supplier === next)
                            ?.unit ?? item.unit;
                      changeItem(i, reprice({ ...item, supplier: next, unit: u }, cat, d.pax));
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
                        reprice({ ...item, unit: e.target.value as Unit, qty: 1 }, cat, d.pax),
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
                <label>
                  כמות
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
                  placeholder={String((amount({ ...item, sale: null }, d.margin) ?? 0) / 100)}
                  defaultValue={item.sale === null ? "" : item.sale / 100}
                  onChange={(e) => changeItem(i, { ...item, sale: cents(e.target.value) })}
                />
              </label>
            )}
          </div>
          <div className="tw-row">
            <small>
              {chosen || item.source === "bid" ? "הצעת הספק" : item.source} · {item.qty} ×{" "}
              <bdi>{usd(item.cost)}</bdi> ליחידת חיוב · {units[item.unit]}
            </small>
            <strong>
              מכירה <bdi>{usd(amount(item, d.margin))}</bdi>
            </strong>
            {item.supplier && item.cost != null && d.pax && (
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
