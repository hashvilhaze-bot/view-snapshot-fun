import { useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import { ArrowLeft, Check, RefreshCw } from "lucide-react";
import {
  phases,
  quoteTotal,
  reprice,
  totals,
  usd,
  type Deal,
  type Draft,
  type Catalog,
  type TripFile,
  type Share,
} from "@/lib/trips";
import { dateLabel } from "@/lib/cms";
import { TripDocument } from "@/components/trip-document";
import { Items } from "./items";
import type { SaveBook } from "./catalog";
type Run = (op: string, args?: object) => Promise<boolean>;
export type Path = { path: string; name: string; published: boolean };
const events: Record<string, string> = {
  create: "פתיחת עסקה",
  save: "שמירה",
  request: "הכנת קישורי ספקים",
  bid: "תשובת ספק",
  choose: "בחירת ספק",
  offer: "הפקת הצעה",
  shared: "הצעה נשלחה למטיילים",
  accept: "אישור מטיילים",
  changes: "בקשת שינוי",
  confirm: "אישור סופי",
  revise: "חזרה לעריכה",
  restore: "שחזור",
  mail: "העברה לשליחה",
  close: "סיום ללא הזמנה",
};
function ShareBox({ link, run, phase }: { link: Share; run: Run; phase: Deal["phase"] }) {
  const [msg, set] = useState("");
  if (!link.token) return <small>הקישור כבר אינו בתוקף</small>;
  const url = location.origin + "/trip-file#" + link.token;
  return (
    <div>
      <div className="tw-flex">
        <a className="tw-link" href={url} target="_blank" rel="noreferrer">
          פתיחת הקישור האישי
        </a>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              set("הקישור האישי הועתק");
            } catch {
              set("פתחו את הקישור והעתיקו את הכתובת משורת הדפדפן.");
            }
          }}
        >
          העתקת קישור
        </button>
        {link.recipient && (
          <button
            onClick={() => {
              if (confirm("לשלוח כעת קישור אישי לכתובת " + link.recipient + "?"))
                void run("mail", { link: link.id });
            }}
          >
            שליחה במייל
          </button>
        )}
      </div>
      <small role="status">
        {msg} {link.recipient}{" "}
        {link.delivery &&
          link.mail_phase === phase &&
          (link.delivery === "accepted"
            ? "· שירות המייל קיבל את ההודעה"
            : link.delivery === "failed"
              ? "· שליחת המייל נכשלה"
              : "· טרם התקבל אישור מסירה")}{" "}
        · בתוקף עד {dateLabel(link.expires)}
      </small>
    </div>
  );
}
function Responses({ deal: t, cat, run }: { deal: Deal; cat: Catalog; run: Run }) {
  const [picks, select] = useState<string[]>([]);
  const [view, preview] = useState<string>("");
  const active = t.links.filter((l) => !l.revoked);
  const available = cat.suppliers.filter((s) => !active.some((a) => a.supplier === s.id));
  const chosen = t.links.find((a) => a.id === t.chosen);
  const list = t.phase === "request" ? active : chosen ? [chosen] : [];
  const client = active.find((l) => !l.supplier);
  return (
    <>
      {list.length > 0 && (
        <section className="tw-panel">
          <h3>{t.phase === "request" ? "השוואת הצעות ספקים" : "הספק שנבחר"}</h3>
          <div className={list.length > 1 ? "tw-compare" : ""}>
            {list.map((l) => (
              <div key={l.id} className="tw-item">
                <div className="tw-row">
                  <h4>{cat.suppliers.find((s) => s.id === l.supplier)?.name}</h4>
                  <strong>
                    {l.response?.action === "decline" ? (
                      "הספק לא זמין"
                    ) : l.response ? (
                      <bdi>{usd(quoteTotal(l))}</bdi>
                    ) : (
                      "ממתינים למענה"
                    )}
                  </strong>
                </div>
                {l.response?.costs && (
                  <details>
                    <summary>פירוט התעריפים</summary>
                    {l.response.costs.map((x, i) => (
                      <div className="tw-row" key={i}>
                        <bdi>{l.view_data.lines[i]?.name}</bdi>
                        <bdi>
                          {l.view_data.lines[i]?.qty} × {usd(x)}
                        </bdi>
                      </div>
                    ))}
                  </details>
                )}
                {l.response?.note && <p dir="auto">{l.response.note}</p>}
                {l.response?.booking?.action === "changes" && (
                  <p role="alert">
                    הספק ביקש שינוי · {l.response.booking.note}. חזרו לעריכה ושלחו את הגרסה החדשה
                    לאישור.
                  </p>
                )}
                {t.phase === "request" && l.token && l.response?.action === "quote" && (
                  <button
                    className="tw-main"
                    onClick={() => {
                      if (
                        confirm(
                          "לבחור בהצעה ולהעביר את העלויות לעסקה? שאר הקישורים יבוטלו וההצעות יישמרו בהיסטוריה.",
                        )
                      )
                        void run("choose", { link: l.id });
                    }}
                  >
                    בחירה בהצעה
                  </button>
                )}
                <ShareBox link={l} phase={t.phase} run={run} />
              </div>
            ))}
          </div>
        </section>
      )}
      {t.phase === "request" && available.length > 0 && (
        <section className="tw-panel">
          <h3>פנייה לספק נוסף</h3>
          {available.map((s) => (
            <label key={s.id} className="tw-ck">
              <input
                type="checkbox"
                checked={picks.includes(s.id)}
                onChange={(e) =>
                  select(e.target.checked ? [...picks, s.id] : picks.filter((i) => i !== s.id))
                }
              />
              {s.name}
            </label>
          ))}
          <button
            disabled={!picks.length}
            onClick={() => void run("request", { suppliers: picks })}
          >
            הפקת קישורים נוספים
          </button>
        </section>
      )}
      {client && (
        <section className="tw-panel">
          <h3>{t.phase === "won" ? "אישור ההזמנה למטיילים" : "הקישור למטיילים"}</h3>
          <p>
            {client.response?.action === "changes"
              ? "המטיילים ביקשו שינוי. חזרו לעריכה כדי לעדכן את ההצעה."
              : client.response
                ? "המטיילים אישרו את ההצעה"
                : "העבירו את הקישור למטיילים במייל או בהודעה אישית."}{" "}
            {client.response?.note}
          </p>
          <ShareBox link={client} phase={t.phase} run={run} />
          {t.phase === "ready" && (
            <div>
              <p>
                אחרי שהעברתם את הקישור בהודעה אישית, סמנו שההצעה נשלחה. שליחה במייל מכאן תעדכן את
                הליד אוטומטית.
              </p>
              <button onClick={() => void run("shared")}>סימון ההצעה כנשלחה</button>
            </div>
          )}
        </section>
      )}
      {t.links.length > 0 && (
        <details className="tw-panel">
          <summary>עותקי המסמכים והצעות קודמות ({t.links.length})</summary>
          {t.links.map((l) => (
            <div key={l.id}>
              <button onClick={() => preview(view === l.id ? "" : l.id)}>
                {l.supplier ? cat.suppliers.find((x) => x.id === l.supplier)?.name : "מטיילים"} ·{" "}
                {dateLabel(l.issued_at)} · {l.revoked ? "בארכיון" : "לצפייה"}
              </button>
              {view === l.id && (
                <TripDocument
                  data={{
                    ...l.view_data,
                    phase: l.revoked ? (l.supplier ? "request" : "offered") : t.phase,
                    response: l.response,
                    expires: l.expires,
                    confirmed: t.history.find((h) => h.event === "confirm")?.saved_at ?? null,
                  }}
                />
              )}
            </div>
          ))}
        </details>
      )}
    </>
  );
}
export function Workspace({
  t,
  cat,
  save,
  run,
  paths,
  refresh,
}: {
  t: Deal;
  cat: Catalog;
  save: SaveBook;
  run: Run;
  paths: Path[];
  refresh: () => void;
}) {
  const [d, setDoc] = useState(t.doc),
    [picks, select] = useState<string[]>(t.doc.picks ?? []),
    [days, period] = useState(t.doc.validity ?? 14),
    [preview, show] = useState(false),
    [hint, notify] = useState(""),
    [fetching, wait] = useState(false);
  const dirty = JSON.stringify(d) !== JSON.stringify(t.doc);
  useBlocker({
    shouldBlockFn: () => dirty && !window.confirm("לצאת בלי לשמור את השינויים בעסקה?"),
    enableBeforeUnload: dirty,
  });
  const draft = t.phase === "draft",
    chosen = t.phase === "chosen",
    editable = draft || chosen;
  const patch = (delta: Partial<Draft>) => setDoc((prev) => ({ ...prev, ...delta }));
  const { cost, sale, profit, margin } = totals(d);
  const valid =
    !!d.pax &&
    d.pax <= 999 &&
    d.hotels.every(
      (h) =>
        h.name.trim() &&
        h.city.trim() &&
        Number(h.nights) > 0 &&
        h.stars.trim() &&
        (!h.url || /^https?:\/\//i.test(h.url)),
    ) &&
    d.dates.trim() &&
    d.request.trim() &&
    d.items.length > 0 &&
    d.items.every((i) => i.qty > 0 && i.qty <= 100000 && i.source !== "לא זמין");
  const offerOk =
    sale !== null &&
    sale > 0 &&
    d.itinerary.trim() &&
    d.title.trim() &&
    d.terms.trim() &&
    days >= 1 &&
    days <= 90;
  const file: TripFile = {
    id: t.id,
    kind: "client",
    phase: "offered",
    name: d.name,
    title: d.title,
    dates: d.dates,
    pax: d.pax ?? 0,
    itinerary: d.itinerary,
    hotels: d.hotels,
    lines: d.details
      ? d.items.map((i) => ({
          name: i.title || i.label,
          qty: i.qty,
          cost: null,
          unit: i.unit,
          amount: totals({ margin: d.margin, items: [i] }).sale ?? 0,
        }))
      : [],
    terms: d.terms,
    total: sale ?? 0,
    expires: new Date(Date.now() + 86400000 * Math.min(90, Math.max(1, days || 14))).toISOString(),
    confirmed: null,
    response: null,
  };
  async function load(p: Path) {
    if (d.itinerary && !confirm("להחליף את ימי המסלול בעותק מהאתר?")) return;
    wait(true);
    notify("");
    try {
      const stages = p.published
        ? (await import("@/lib/library"))
            .publicEntry(p.path)
            .then((r) => (r?.state === "published" ? r.doc.stages : []))
        : (await import("@/lib/treks/itineraries")).examples[p.path.split("/").pop()!]?.stages;
      const list = await stages;
      if (!list?.length) throw Error();
      patch({
        title: p.name,
        itinerary: list
          .map((x, i) =>
            ["יום " + (i + 1) + " · " + x.start + " ← " + x.end, x.time, x.story]
              .filter(Boolean)
              .join("\n"),
          )
          .join("\n\n"),
      });
    } catch {
      notify("לא הצלחנו למשוך את ימי המסלול. נסו שוב או הזינו אותם ידנית.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="tw-banner">
        <div>
          <small>
            עסקה #{t.id} · גרסה {t.rev}
          </small>
          <h3>{d.name}</h3>
          <p>
            {d.dates} · {d.pax || "?"} מטיילים
          </p>
        </div>
        <div>
          <strong>{phases[t.phase]}</strong>
          <button disabled={dirty} onClick={refresh}>
            <RefreshCw size={16} />
            בדיקת עדכונים
          </button>
        </div>
      </div>
      <ol className="tw-steps">
        {(Object.keys(phases) as Deal["phase"][])
          .filter((k) => k !== "closed")
          .map((k) => (
            <li key={k} aria-current={t.phase === k ? "step" : undefined}>
              {phases[k]}
            </li>
          ))}
      </ol>
      {t.phase === "booking" && !t.links.find((l) => l.id === t.chosen)?.response?.booking && (
        <div className="tw-panel">
          <h3>המטיילים אישרו. עכשיו מעבירים לספק לאישור סופי</h3>שלחו לספק את הקישור האישי שלו.
          אישורו יפיק את שני אישורי ההזמנה.
        </div>
      )}
      {t.phase === "won" && (
        <div className="tw-panel">
          <h3>
            <Check /> ההזמנה אושרה
          </h3>
          שני הקישורים מציגים כעת אישורי הזמנה. שלחו לכל צד את הקישור שלו בלבד.
        </div>
      )}
      {editable && (
        <section className="tw-panel">
          <h3>פרטי הפנייה והמסלול</h3>
          <div className="tw-grid">
            {(
              [
                ["name", "שם המטיילים"],
                ["phone", "טלפון"],
                ["email", "מייל"],
                ["dates", "תאריכי הנסיעה"],
                ["vendorDates", "מועדים באנגלית לספק (אם שונים)"],
              ] as const
            ).map(([k, title]) => (
              <label key={k}>
                {title}
                <input
                  value={d[k] ?? ""}
                  disabled={chosen && (k === "dates" || k === "vendorDates")}
                  onChange={(e) => patch({ [k]: e.target.value })}
                />
              </label>
            ))}
            <label>
              מספר מטיילים
              <input
                type="number"
                min={1}
                max={999}
                disabled={chosen}
                value={d.pax ?? ""}
                onChange={(e) => {
                  const pax =
                    Math.min(999, Math.max(0, Math.trunc(Number(e.target.value)))) || null;
                  patch({ pax, items: d.items.map((i) => reprice(i, cat, pax)) });
                }}
              />
            </label>
          </div>
          <label>
            פרטי הפנייה והערות פנימיות
            <textarea rows={2} value={d.notes} onChange={(e) => patch({ notes: e.target.value })} />
          </label>
          {!chosen && (
            <div className="tw-grid">
              <label>
                העתקת ימי טיול מהאתר
                <select
                  value=""
                  disabled={fetching}
                  onChange={(e) => {
                    const p = paths.find((x) => x.path === e.target.value);
                    if (p) void load(p);
                  }}
                >
                  <option value="">בחירת מסלול</option>
                  {paths.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {hint && <p role="alert">{hint}</p>}
          <label>
            כותרת למטיילים
            <input value={d.title} onChange={(e) => patch({ title: e.target.value })} />
          </label>
          <label>
            מסלול הטיול למטיילים
            <textarea
              rows={5}
              value={d.itinerary}
              onChange={(e) => patch({ itinerary: e.target.value })}
            />
          </label>
          <label>
            מסלול ובקשה לספק באנגלית
            <textarea
              dir="ltr"
              rows={4}
              disabled={chosen}
              placeholder="Itinerary, dates, inclusions and special requests"
              value={d.request}
              onChange={(e) => patch({ request: e.target.value })}
            />
          </label>
          <small>
            כתבו את הבקשה ואת פרטי המלונות באנגלית. אלה יוצגו לספקים יחד עם המועדים, מספר המטיילים
            והשירותים.
          </small>
          <details>
            <summary>מלונות ולינה ({d.hotels.length})</summary>
            {d.hotels.map((h, i) => (
              <div key={i} className="tw-grid">
                {(
                  [
                    ["name", "שם המלון"],
                    ["city", "עיר"],
                    ["nights", "לילות"],
                    ["stars", "רמת המלון"],
                    ["url", "כתובת האתר"],
                    ["rating", "דירוג אורחים (רשות)"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      disabled={chosen}
                      value={h[key]}
                      onChange={(e) =>
                        patch({
                          hotels: d.hotels.map((x, j) =>
                            j === i ? { ...h, [key]: e.target.value } : x,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
                {!chosen && (
                  <button onClick={() => patch({ hotels: d.hotels.filter((_, j) => i !== j) })}>
                    הסרת מלון
                  </button>
                )}
              </div>
            ))}
            {!chosen && (
              <button
                onClick={() =>
                  patch({
                    hotels: [
                      ...d.hotels,
                      { name: "", city: "", nights: "", stars: "", url: "", rating: "" },
                    ],
                  })
                }
              >
                הוספת מלון
              </button>
            )}
          </details>
        </section>
      )}
      {editable && <Items d={d} patch={patch} cat={cat} save={save} chosen={chosen} />}
      {t.phase !== "draft" && <Responses deal={t} cat={cat} run={run} />}
      <section className="tw-panel">
        <h3>תמחור פנימי</h3>
        {editable && (
          <div className="tw-grid">
            <label>
              יעד רווחיות (%)
              <input
                type="number"
                step=".01"
                min={0}
                max={99.99}
                value={d.margin ?? ""}
                onChange={(e) => {
                  const m = e.target.valueAsNumber;
                  patch({ margin: m >= 0 && m < 100 ? Math.round(m * 100) / 100 : null });
                }}
              />
            </label>
          </div>
        )}
        <div className="tw-metrics">
          {[
            ["עלות ספק", usd(cost)],
            ["מחיר למטיילים", usd(sale)],
            ["רווח", usd(profit)],
            ["שיעור רווח", margin],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <bdi>{v}</bdi>
            </div>
          ))}
        </div>
        {cost === null && (
          <small>כדי לחשב מחיר דרושה עלות לכל שירות. אפשר לבקש מהספק להשלים אותה.</small>
        )}
        {profit !== null && profit < 0 && (
          <p role="alert">המחיר נמוך מהעלות. בדקו את מחירי המכירה הידניים.</p>
        )}
      </section>
      {chosen && (
        <section className="tw-panel">
          <h3>הכנת הצעה למטיילים</h3>
          <label>
            תנאי תשלום, ביטול ומה כלול
            <textarea value={d.terms} rows={5} onChange={(e) => patch({ terms: e.target.value })} />
          </label>
          <div className="tw-flex">
            <label>
              תוקף בימים
              <input
                type="number"
                min={1}
                max={90}
                value={days || ""}
                onChange={(e) => period(Math.floor(+e.target.value))}
              />
            </label>
            <label className="tw-ck">
              <input
                type="checkbox"
                checked={d.details}
                onChange={(e) => patch({ details: e.target.checked })}
              />
              הצגת מחיר לכל סעיף
            </label>
            <button disabled={!offerOk} onClick={() => show(!preview)}>
              תצוגה מקדימה
            </button>
          </div>
          {preview && offerOk && <TripDocument data={file} />}
        </section>
      )}
      {draft && (
        <section className="tw-panel">
          <h3>בחירת ספקים לבקשת מחיר</h3>
          {!cat.suppliers.length && <p>הוסיפו ספק בלשונית ״מוצרים ומחירונים״.</p>}
          <div className="tw-flex">
            {cat.suppliers.map((s) => (
              <label key={s.id} className="tw-ck">
                <input
                  type="checkbox"
                  checked={picks.includes(s.id)}
                  onChange={(e) =>
                    select(e.target.checked ? [...picks, s.id] : picks.filter((i) => i !== s.id))
                  }
                />
                {s.name}
              </label>
            ))}
          </div>
          <p>
            כל ספק יקבל קישור לכל שירותי הטיול. יוצגו בו רק מחירים ששייכים לו. הפקת הקישורים נפרדת
            משליחת המייל.
          </p>
        </section>
      )}
      {editable && (
        <div className="tw-bar">
          <small role="status">
            {dirty
              ? "יש שינויים לשמירה"
              : draft
                ? !valid
                  ? "השלימו מועדים, מטיילים, בקשה, שירותים ופרטי מלונות"
                  : !picks.length
                    ? "סמנו ספק אחד או יותר"
                    : "מוכן לבקשת מחיר"
                : !offerOk
                  ? "השלימו מסלול, מחיר ותנאים"
                  : "מוכן להפקה"}
          </small>
          <button
            disabled={!dirty || fetching}
            onClick={() => void run("save", { doc: { ...d, picks, validity: days } })}
          >
            שמירת עסקה
          </button>
          {draft ? (
            <button
              className="tw-main"
              disabled={dirty || !valid || !picks.length}
              onClick={() => void run("request", { suppliers: picks })}
            >
              הפקת קישורים לספקים
              <ArrowLeft size={15} />
            </button>
          ) : (
            <button
              className="tw-main"
              disabled={dirty || !offerOk}
              onClick={() => {
                if (
                  confirm(
                    "להפיק קישור אישי למטיילים? אחרי ההפקה תוכלו לשלוח את הקישור במייל או בהודעה.",
                  )
                )
                  void run("offer", { days });
              }}
            >
              הפקת הצעה למטיילים
            </button>
          )}
        </div>
      )}
      {t.phase !== "won" && (
        <div className="tw-flex">
          {!draft && (
            <button
              disabled={dirty}
              onClick={() => {
                if (confirm("לחזור לטיוטה ולבטל את כל הקישורים והאישורים הקיימים?"))
                  void run("revise");
              }}
            >
              חזרה לעריכה
            </button>
          )}
          {t.phase !== "closed" && (
            <button
              disabled={dirty}
              onClick={() => {
                if (confirm("לסיים ללא הזמנה? הקישורים יבוטלו והליד יסומן כלא רלוונטי."))
                  void run("close");
              }}
            >
              סיום ללא הזמנה
            </button>
          )}
        </div>
      )}
      <details className="tw-panel">
        <summary>היסטוריה וגרסאות ({t.history.length})</summary>
        {t.history.map((h) => (
          <div key={h.rev} className="tw-row">
            <span>
              #{h.rev} · {events[h.event]} · {dateLabel(h.saved_at)} · {h.actor}
            </span>
            {h.rev !== t.rev && t.phase !== "won" && (
              <button
                disabled={dirty}
                onClick={() => {
                  if (confirm("לשחזר לטיוטה ולבטל קישורים ואישורים קודמים?"))
                    void run("restore", { restore: h.rev });
                }}
              >
                שחזור לטיוטה
              </button>
            )}
          </div>
        ))}
      </details>
    </>
  );
}
