import { useState } from "react";
import {
  categories,
  units,
  cents,
  usd,
  upsertRate,
  rateIndex,
  type Catalog,
  type Product,
  type Unit,
  type Rate,
} from "@/lib/trips";
import { FileSpreadsheet, Plus, Search, SlidersHorizontal, Pencil, Check } from "lucide-react";
import type { ImportRow } from "@/lib/trip-xlsx";
export type SaveBook = (doc: Catalog) => Promise<boolean>;
type Panel = { cat: Catalog; save: SaveBook };
export function PriceBook({ cat, save }: Panel) {
  const [current, select] = useState(cat.suppliers[0]?.id || "");
  const [margin, setMargin] = useState(String(cat.margin ?? ""));
  const supplier = cat.suppliers.find((s) => s.id === current);
  const [search, find] = useState("");
  const [category, filter] = useState("");
  const [panel, open] = useState(cat.suppliers.length ? "" : "supplier");
  function toggle(name: string) {
    open(panel === name ? (cat.suppliers.length ? "" : "supplier") : name);
  }
  function switchTo(id: string) {
    select(id);
    find("");
    filter("");
    open(id ? "" : "supplier");
  }
  const rates = cat.rates.filter((r) => r.supplier === current);
  const products = cat.products.filter((p) => rates.some((r) => r.product === p.code));
  return (
    <>
      <div className="tw-panel tw-book-head">
        <div className="tw-flex">
          <label>
            בחירת ספק
            <select value={current} onChange={(e) => switchTo(e.target.value)}>
              <option value="">הוספת ספק</option>
              {cat.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {supplier && (
            <button aria-expanded={panel === "supplier"} onClick={() => toggle("supplier")}>
              <Pencil size={16} />
              פרטי הספק
            </button>
          )}
          <button onClick={() => switchTo("")}>
            <Plus size={17} />
            הוספת ספק
          </button>
          <button aria-expanded={panel === "margin"} onClick={() => toggle("margin")}>
            <SlidersHorizontal size={16} />
            יעד רווחיות {cat.margin != null ? cat.margin + "%" : ""}
          </button>
          {supplier && (
            <button
              className="tw-main"
              aria-expanded={panel === "excel"}
              onClick={() => toggle("excel")}
            >
              <FileSpreadsheet size={17} />
              ייבוא וייצוא באקסל
            </button>
          )}
        </div>
      </div>
      <div className="tw-panel" hidden={panel !== "margin"}>
        <h3>הגדרות תמחור</h3>
        <form
          className="tw-flex"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await save({ ...cat, margin: Number(margin) }))
              open(cat.suppliers.length ? "" : "supplier");
          }}
        >
          <label>
            יעד רווחיות ממחיר המכירה (%)
            <input
              required
              type="number"
              min={0}
              max={99.99}
              step="0.01"
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
            />
          </label>
          <button>שמירת ברירת מחדל</button>
        </form>
        <small>יחול על עסקאות חדשות. כל המחירים בדולר ארה״ב.</small>
      </div>

      <div hidden={panel !== "supplier"} className="tw-panel">
        <div className="tw-row">
          <h3>{supplier ? "עריכת פרטי הספק" : "הוספת ספק למחירון"}</h3>
          {!supplier && cat.suppliers.length > 0 && (
            <button onClick={() => switchTo(cat.suppliers[0]!.id)}>ביטול</button>
          )}
        </div>
        <small>אפשר להתחיל בשם בלבד. כדי לשלוח בקשה במייל, הוסיפו כתובת לפני הפקת הקישור.</small>
        <form
          className="tw-flex"
          key={current}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              s = {
                ...supplier,
                id: current || crypto.randomUUID(),
                name: String(f.get("name")).trim(),
                email: String(f.get("email")).trim(),
              };
            if (
              !s.name ||
              cat.suppliers.some(
                (x) => x.id !== current && x.name.toLowerCase() === s.name.toLowerCase(),
              )
            )
              return alert("יש לתת לספק שם ייחודי.");
            if (
              await save({
                ...cat,
                suppliers: current
                  ? cat.suppliers.map((x) => (x.id === current ? s : x))
                  : [...cat.suppliers, s],
              })
            )
              switchTo(s.id);
          }}
        >
          <label>
            שם הספק
            <input required name="name" defaultValue={supplier?.name} maxLength={120} />
          </label>
          <label>
            מייל הספק (לשליחה מהמערכת)
            <input dir="ltr" name="email" type="email" defaultValue={supplier?.email} />
          </label>
          <button className="tw-main">שמירת ספק</button>
        </form>
      </div>
      {supplier && (
        <div key={current} className="tw-supplier">
          <div hidden={panel !== "excel"}>
            <Upload cat={cat} supplier={current} save={save} />
          </div>
          <div className="tw-panel">
            <div className="tw-row">
              <h3>
                בנק מוצרים · <bdi>{supplier.name}</bdi>
              </h3>
              <strong>
                {products.length} מוצרים · {rates.length} תעריפים
              </strong>
            </div>
            {supplier.lastImport &&
              (supplier.lastImport.skipped.length > 0 ||
                supplier.lastImport.missing.length > 0) && (
                <details className="tw-review">
                  <summary>
                    לבדיקה מהייבוא האחרון · {supplier.lastImport.skipped.length} תעריפים שלא נשמרו,{" "}
                    {supplier.lastImport.missing.length} מוצרים ללא מחיר בקובץ
                  </summary>
                  <small>
                    <bdi>{supplier.lastImport.file}</bdi> · {supplier.lastImport.date}
                  </small>
                  {supplier.lastImport.skipped.map((v, i) => (
                    <p key={i}>
                      <bdi>{v}</bdi>
                    </p>
                  ))}
                  {supplier.lastImport.missing.length > 0 && (
                    <>
                      <strong>ללא מחיר ספק בקובץ</strong>
                      <ul>
                        {supplier.lastImport.missing.map((v, i) => (
                          <li key={i}>
                            <bdi>{v}</bdi>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </details>
              )}
            <div className="tw-flex tw-filters-row">
              <label className="tw-search">
                <Search size={16} />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                  aria-label="חיפוש מוצר"
                  placeholder="חיפוש טרק, מלון או שירות"
                />
              </label>
              <label>
                <select
                  aria-label="סינון לפי קטגוריה"
                  value={category}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">כל הקטגוריות</option>
                  {Object.entries(categories)
                    .filter(([id]) => products.some((p) => p.category === id))
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </label>
              {(search || category) && (
                <button
                  onClick={() => {
                    filter("");
                    find("");
                  }}
                >
                  ניקוי סינון
                </button>
              )}
            </div>
            <RateForm cat={cat} supplier={current} save={save} />
            <RateMatrix
              rates={rates}
              products={products.filter(
                (p) =>
                  (!category || p.category === category) &&
                  (p.label + " " + categories[p.category])
                    .toLowerCase()
                    .includes(search.trim().toLowerCase()),
              )}
            />
          </div>
        </div>
      )}
    </>
  );
}
function RateMatrix({ rates, products }: { rates: Rate[]; products: Product[] }) {
  const columns = [...new Set(rates.map((r) => r.pax))].sort((a, b) => a - b);
  const groupLabel = (n: number) => (n ? (n === 1 ? "מטייל אחד" : n + " מטיילים") : "כל הרכב");
  if (!products.length) return <p>אין תעריפים להצגה. אפשר להעלות מחירון או להוסיף תעריף ידנית.</p>;
  return (
    <>
      <small>
        המחירים בדולרים ליחידת חיוב. מקף מסמן שחסר מחיר להרכב הזה. פתחו את שם המוצר לצפייה במקור
        ובהערות.
      </small>
      <div
        className="tw-scroll tw-table"
        tabIndex={0}
        role="region"
        aria-label="מחירי הספק לפי מספר מטיילים"
      >
        <table aria-label="תעריפים בדולרים לפי הרכב">
          <thead>
            <tr>
              <th scope="col">מוצר</th>
              <th scope="col">יחידה</th>
              {columns.map((n) => (
                <th key={n} scope="col">
                  {groupLabel(n)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.flatMap((p) => {
              const list = rates.filter((r) => r.product === p.code);
              return [...new Set(list.map((r) => r.unit))].map((u) => {
                const group = list.filter((r) => r.unit === u);
                const first = group[0]!;
                const shared = group.every(
                  (r) =>
                    r.note === first.note && r.date === first.date && r.source === first.source,
                );
                return (
                  <tr key={p.code + ":" + u}>
                    <th scope="row">
                      <details>
                        <summary>
                          <span>
                            <bdi>{p.label}</bdi>
                            <small>
                              {categories[p.category]}
                              {p.days && " · " + p.days + " ימים"}
                            </small>
                          </span>
                        </summary>
                        {shared ? (
                          <>
                            <small>
                              <bdi>{first.source}</bdi> · {first.date}
                            </small>
                            {first.note && <small className="tw-note">{first.note}</small>}
                          </>
                        ) : (
                          group.map((r) => (
                            <small key={r.pax}>
                              {groupLabel(r.pax)} · <bdi>{r.source}</bdi> · {r.date}{" "}
                              <span className="tw-note">{r.note}</span>
                            </small>
                          ))
                        )}
                      </details>
                    </th>
                    <td>
                      <span className="tw-mobile-label" aria-hidden="true">
                        יחידת חיוב
                      </span>
                      {units[u]}
                    </td>
                    {columns.map((n) => {
                      const r = group.find((r) => r.pax === n);
                      return (
                        <td key={n}>
                          <span className="tw-mobile-label" aria-hidden="true">
                            {groupLabel(n)}
                          </span>
                          {!r ? (
                            <span aria-label="אין מחיר">—</span>
                          ) : r.state === "fixed" ? (
                            <bdi>{usd(r.cost)}</bdi>
                          ) : r.state === "na" ? (
                            "לא זמין"
                          ) : (
                            "לפי בקשה"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
function RateForm({ supplier, cat, save }: Panel & { supplier: string }) {
  const [product, set] = useState(""),
    [mode, change] = useState<Rate["state"]>("fixed");
  return (
    <details className="tw-fold">
      <summary>הוספה או עדכון של תעריף</summary>
      <form
        className="tw-grid"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form),
            val = (k: string) => String(f.get(k) || "").trim();
          const p: Product = cat.products.find((x) => x.code === product) ?? {
            code: crypto.randomUUID(),
            label: val("name"),
            category: val("category") as Product["category"],
            days: val("days"),
          };
          if (
            !p.label ||
            (!product && cat.products.some((x) => x.label.toLowerCase() === p.label.toLowerCase()))
          )
            return alert("בחרו מוצר קיים או הזינו שם חדש.");
          const rate: Rate = {
            supplier,
            product: p.code,
            unit: val("unit") as Unit,
            pax: Number(val("pax")),
            cost: mode === "fixed" ? cents(val("cost")) : null,
            state: mode,
            source: val("source") || "עדכון ידני",
            date: new Date().toISOString().slice(0, 10),
          };
          if (mode === "fixed" && rate.cost == null) return alert("בדקו את המחיר.");
          const old = cat.rates[rateIndex(cat.rates, rate)];
          if (old && !confirm("לעדכן את התעריף הקיים (" + usd(old.cost) + ")?")) return;
          if (
            await save({
              ...cat,
              products: product ? cat.products : [...cat.products, p],
              rates: upsertRate(cat.rates, rate),
            })
          ) {
            form.reset();
            set("");
            change("fixed");
          }
        }}
      >
        <label>
          מוצר
          <select value={product} onChange={(e) => set(e.target.value)}>
            <option value="">מוצר חדש</option>
            {cat.products.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {!product && (
          <>
            <label>
              שם המוצר באנגלית
              <input required name="name" maxLength={160} placeholder="למלון הוסיפו עיר וסוג חדר" />
            </label>
            <label>
              קטגוריה
              <select name="category">
                {Object.entries(categories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              אורך בימים
              <input name="days" type="number" min={1} />
            </label>
          </>
        )}
        <label>
          מספר מטיילים (0 לכל הרכב)
          <input required name="pax" type="number" min={0} max={999} />
        </label>
        <label>
          יחידת חיוב
          <select name="unit">
            {Object.entries(units).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          תמחור
          <select value={mode} onChange={(e) => change(e.target.value as Rate["state"])}>
            <option value="fixed">מחיר קבוע</option>
            <option value="request">לפי בקשה</option>
            <option value="na">לא זמין</option>
          </select>
        </label>
        {mode === "fixed" && (
          <label>
            עלות ליחידה בדולר
            <input type="number" min="0" step=".01" name="cost" required />
          </label>
        )}
        <label>
          מקור המחיר
          <input name="source" placeholder="למשל מייל מהספק" />
        </label>
        <button className="tw-main">שמירת תעריף</button>
      </form>
    </details>
  );
}
function Upload({ cat, supplier, save }: Panel & { supplier: string }) {
  const [rows, set] = useState<ImportRow[]>([]),
    [missing, setMissing] = useState<string[] | null>(null),
    [notes, setNotes] = useState<string[][]>([]),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [name, fileName] = useState("");
  const [view, show] = useState("changed");
  const chosen = rows.filter((r) => r.chosen),
    available = rows.filter((r) => r.rate);
  const changed = rows.filter((r) => r.reason !== "ללא שינוי");
  const views = [
    ["changed", "חדשים ועדכונים", changed],
    ["check", "לבדיקה אישית", changed.filter((r) => r.manual || !r.rate)],
    ["selected", "נבחרו לשמירה", chosen],
    ["all", "כל התעריפים", rows],
  ] as const;
  const visible = views.find(([id]) => id === view)![2];
  return (
    <section className="tw-panel">
      <h3>עדכון מחירים באקסל</h3>
      <p>העלו קובץ בתבנית המחירון. רק התעריפים שתסמנו יישמרו. ודאו שהקובץ שייך לספק שבחרתם.</p>
      <div className="tw-flex">
        <label>
          בחירת קובץ Excel
          <input
            disabled={busy}
            type="file"
            accept=".xlsx"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              e.target.value = "";
              set([]);
              setNotes([]);
              show("changed");
              setMissing(null);
              warn("");
              wait(true);
              fileName(f.name);
              try {
                const r = await (await import("@/lib/trip-xlsx")).readRates(f, cat, supplier);
                set(r.rows);
                if (r.rows.every((row) => row.reason === "ללא שינוי")) show("all");
                setNotes(r.details);
                setMissing(r.missing);
                if (!r.rows.length) warn("לא נמצאו מחירים בקובץ.");
              } catch (err) {
                warn(err instanceof Error ? err.message : "לא ניתן לקרוא את הקובץ.");
              } finally {
                wait(false);
              }
            }}
          />
        </label>
        <button
          disabled={!cat.rates.some((r) => r.supplier === supplier)}
          onClick={async () => {
            (await import("@/lib/trip-xlsx")).exportBook(cat, supplier);
          }}
        >
          ייצוא המחירון לספק
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {missing && (
        <div className="tw-review">
          <strong>מחירי ספק לטרק בלבד ושירותים נוספים</strong>
          <p>
            מחירי החבילות ומספר הימים באתר משמשים לעיון בלבד. מחירים יומיים שנכתבו בהערות דורשים
            סימון נפרד.
          </p>
          {!!missing.length && (
            <details>
              <summary>{missing.length} מוצרים ללא מחיר ספק בקובץ</summary>
              <ul>
                {missing.map((v, i) => (
                  <li key={i}>
                    <bdi>{v}</bdi>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {rows.length > 0 && (
        <>
          <h4>
            {name} · {available.length} תעריפים לבחירה
          </h4>
          <p>הסינון משנה את התצוגה בלבד. בחירה מרוכזת חלה על כל הקובץ. רק שורות מסומנות יישמרו.</p>
          {notes.length > 0 && (
            <details>
              <summary>פירוט מהספק לעיון בלבד</summary>
              <div className="tw-scroll" dir="ltr">
                <table>
                  <tbody>
                    {notes.map((row, i) => (
                      <tr key={i}>
                        {Array.from(row, (v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          <div className="tw-flex">
            <button
              onClick={() =>
                set(
                  rows.map((r) => ({
                    ...r,
                    chosen: !!r.rate && !r.manual,
                  })),
                )
              }
            >
              {missing ? "בחירת מחירי הטבלה ללא חריגות" : "בחירת התעריפים ללא עליות חריגות"}
            </button>
            <button onClick={() => set(rows.map((r) => ({ ...r, chosen: false })))}>
              ניקוי בחירה
            </button>
          </div>
          <div className="tw-filters" role="group" aria-label="סינון שורות הייבוא">
            {views.map(([id, label, entries]) => (
              <button key={id} aria-pressed={view === id} onClick={() => show(id)}>
                {label} <span>{entries.length}</span>
              </button>
            ))}
          </div>
          {!visible.length && <small>אין תעריפים בתצוגה הזאת. אפשר לעבור ל״כל התעריפים״.</small>}
          <div
            className="tw-scroll tw-import"
            tabIndex={0}
            role="region"
            aria-label="השוואת תעריפי הייבוא"
            hidden={!visible.length}
          >
            <table>
              <thead>
                <tr>
                  {["אישור", "מוצר", "מטיילים", "יחידה", "קודם", "חדש", "הערה"].map((c) => (
                    <th scope="col" key={c}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.key}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={r.product.label + " " + (r.candidate.pax || "כל הרכב")}
                        checked={r.chosen}
                        disabled={!r.rate}
                        onChange={() =>
                          set(rows.map((x) => (x.key === r.key ? { ...x, chosen: !x.chosen } : x)))
                        }
                      />
                    </td>
                    <td>
                      <bdi>{r.product.label}</bdi>
                    </td>
                    <td>
                      <span className="tw-mobile-label" aria-hidden="true">
                        מטיילים
                      </span>
                      {r.candidate.pax || "כל הרכב"}
                    </td>
                    <td>
                      <span className="tw-mobile-label" aria-hidden="true">
                        יחידה
                      </span>
                      {units[r.candidate.unit] || "—"}
                    </td>
                    <td>
                      <span className="tw-mobile-label" aria-hidden="true">
                        מחיר קודם
                      </span>
                      <bdi>{usd(r.old?.cost)}</bdi>
                    </td>
                    <td>
                      <span className="tw-mobile-label" aria-hidden="true">
                        מחיר חדש
                      </span>
                      {r.candidate.state !== "fixed"
                        ? r.candidate.state === "na"
                          ? "לא זמין"
                          : "לפי בקשה"
                        : usd(r.candidate.cost)}
                    </td>
                    <td>
                      {r.reason}
                      {r.candidate.note && (
                        <details>
                          <summary>הערות</summary>
                          <small>
                            <bdi>{r.candidate.note}</bdi>
                          </small>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            className="tw-main"
            disabled={!chosen.length}
            onClick={async () => {
              if (
                !confirm(
                  "לאשר " +
                    chosen.length +
                    " תעריפים עבור " +
                    cat.suppliers.find((x) => x.id === supplier)?.name +
                    "?",
                )
              )
                return;
              const merged = (await import("@/lib/trip-xlsx")).mergeRates(cat, rows, missing);
              if (await save(merged)) {
                set([]);
                setNotes([]);
                setMissing(null);
              }
            }}
          >
            <Check size={17} /> שמירת {chosen.length} תעריפים
          </button>
        </>
      )}
    </section>
  );
}
