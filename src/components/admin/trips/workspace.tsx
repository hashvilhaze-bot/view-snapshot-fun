import { useState, useRef } from "react";
import { useBlocker } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RefreshCw,
  Save,
  Send,
  Copy,
  ExternalLink,
  CircleAlert,
  Route,
  NotebookPen,
  UsersRound,
  Calculator,
} from "lucide-react";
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
import { checkSections, nextStep, sections } from "@/lib/trip-flow";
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
          <ExternalLink size={16} /> פתיחת הקישור האישי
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
          <Copy size={16} /> העתקת קישור
        </button>
        {link.recipient && (
          <button
            onClick={() => {
              if (confirm("לשלוח כעת קישור אישי לכתובת " + link.recipient + "?"))
                void run("mail", { link: link.id });
            }}
          >
            <Send size={16} /> שליחה במייל
          </button>
        )}
      </div>
      <small role="status">
        {msg} <bdi>{link.recipient || "אין כתובת מייל. אפשר להעתיק את הקישור."}</bdi>{" "}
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
  const clientBox = client && (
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
      {t.phase === "ready" && client.token && (
        <div>
          <p>
            אחרי שהעברתם את הקישור בהודעה אישית, סמנו שההצעה נשלחה. שליחה במייל מכאן תעדכן את הליד
            אוטומטית.
          </p>
          <button onClick={() => void run("shared")}>סימון ההצעה כנשלחה</button>
        </div>
      )}
    </section>
  );
  return (
    <>
      {(t.phase === "ready" || t.phase === "offered") && clientBox}
      {list.length > 0 && (
        <section className="tw-panel">
          <h3>
            {t.phase === "request"
              ? "השוואת הצעות ספקים"
              : t.phase === "won"
                ? "אישור ההזמנה לספק"
                : "הספק שנבחר"}
          </h3>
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
                        <bdi dir="ltr">
                          {l.view_data.lines[i]?.qty} × {usd(x)} ={" "}
                          {usd(x * l.view_data.lines[i]!.qty)}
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
                {t.phase === "booking" || t.phase === "won" || !l.response ? (
                  <ShareBox link={l} phase={t.phase} run={run} />
                ) : (
                  !l.token && <small>פג תוקף ההצעה</small>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      {t.phase === "request" && available.length > 0 && (
        <details className="tw-panel">
          <summary>פנייה לספק נוסף</summary>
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
        </details>
      )}
      {t.phase !== "ready" && t.phase !== "offered" && clientBox}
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
  tab,
  selectTab,
}: {
  tab: number;
  selectTab: (index: number) => void;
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
  const dirty =
    JSON.stringify(d) !== JSON.stringify(t.doc) ||
    JSON.stringify(picks) !== JSON.stringify(t.doc.picks ?? []) ||
    days !== (t.doc.validity ?? 14);
  const tabsRef = useRef<HTMLDivElement>(null);
  function go(index: number) {
    selectTab(index);
    requestAnimationFrame(() => {
      const button = tabsRef.current?.querySelectorAll("button")[index];
      button?.focus({ preventScroll: true });
      tabsRef.current?.scrollIntoView({ block: "start" });
    });
  }
  useBlocker({
    shouldBlockFn: () => dirty && !window.confirm("לצאת בלי לשמור את השינויים בעסקה?"),
    enableBeforeUnload: dirty,
  });
  const draft = t.phase === "draft",
    chosen = t.phase === "chosen",
    editable = draft || chosen;
  const patch = (delta: Partial<Draft>) => setDoc((prev) => ({ ...prev, ...delta }));
  const { cost, sale, profit, margin } = totals(d);
  const titles = draft ? sections : [...sections.slice(0, 3), "הצעה למטיילים"];
  const icons = [UsersRound, Route, Calculator, draft ? Send : NotebookPen];
  const missing = checkSections(d, draft, picks, days);
  const firstGap = missing.findIndex((g) => g.length > 0);
  const offerOk = firstGap === -1;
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
      <div className="tw-banner" tabIndex={-1}>
        <div>
          <small>
            עסקה #{t.id} · גרסה {t.rev}
          </small>
          <h3>{d.name || "טיול חדש"}</h3>
          <p>
            {d.dates || "מועד טרם נקבע"} ·{" "}
            {d.pax === 1 ? "מטייל אחד" : d.pax ? d.pax + " מטיילים" : "מספר מטיילים לא ידוע"}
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
      {editable && (
        <div ref={tabsRef} className="tw-switch" role="group" aria-label="חלקי העסקה">
          {titles.map((title, i) => {
            const Icon = icons[i]!;
            return (
              <button key={i} aria-pressed={tab === i} onClick={() => go(i)}>
                <Icon size={18} />
                {title}
                {missing[i]?.length ? (
                  <CircleAlert aria-label="יש פרטים להשלמה" size={15} className="tw-warn" />
                ) : (
                  <Check aria-label="מוכן" size={16} className="tw-good" />
                )}
              </button>
            );
          })}
        </div>
      )}
      {!editable && (
        <div className="tw-next">
          <Check size={19} />
          <span>{nextStep(t)}</span>
        </div>
      )}
      {editable && (
        <>
          <section hidden={tab !== 0} className="tw-panel">
            <h3>מי נוסע ומתי?</h3>
            <small>הפרטים הועתקו מהפנייה. שינוי בעסקה ישפיע רק על הטיול הזה.</small>
            <div className="tw-grid tw-people">
              {(
                [
                  ["name", "שם המטיילים"],
                  ["phone", "טלפון"],
                  ["email", "מייל"],
                  ["dates", "תאריכי הנסיעה"],
                ] as const
              ).map(([k, title]) => (
                <label key={k}>
                  {title}
                  <input
                    value={d[k] ?? ""}
                    type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
                    dir={k === "phone" || k === "email" ? "ltr" : "auto"}
                    disabled={chosen && k === "dates"}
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
                    if (pax === d.pax) return;
                    if (
                      d.items.some((i) => i.source === "הזנה ידנית" || i.source === "bid") &&
                      !confirm(
                        "שינוי מספר המטיילים יחליף את המחירים הידניים בתעריפים מהמחירון. להמשיך?",
                      )
                    )
                      return;
                    patch({ pax, items: d.items.map((i) => reprice(i, cat, pax)) });
                  }}
                />
              </label>
            </div>
            {draft && d.items.length > 0 && (
              <small>
                שינוי מספר המטיילים יעדכן את המחירים לפי ההרכב החדש. שירות ללא תעריף מתאים יחכה
                להצעת הספק.
              </small>
            )}
            <label>
              פרטי הפנייה והערות פנימיות
              <textarea
                rows={2}
                value={d.notes}
                onChange={(e) => patch({ notes: e.target.value })}
              />
            </label>
            <small>ההערות הפנימיות גלויות רק לצוות.</small>
          </section>
          <section hidden={tab !== 1} className="tw-panel">
            <h3>התוכנית למטיילים</h3>
            {draft ? (
              <small>אפשר להשלים את התוכנית אחרי בחירת הספק. המסלול כאן יופיע בהצעה בעברית.</small>
            ) : (
              <small>המלונות והמועדים כבר סוכמו עם הספק. לשינוי שלהם חזרו לעריכת הבקשה.</small>
            )}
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
                rows={8}
                placeholder="אפשר לבחור מסלול מהאתר או לכתוב כאן את התוכנית לפי ימים"
                value={d.itinerary}
                onChange={(e) => patch({ itinerary: e.target.value })}
              />
            </label>
            <details className="tw-fold" key={d.hotels.length} open={d.hotels.length > 0}>
              <summary>מלונות ולינה ({d.hotels.length})</summary>
              <small>
                הפרטים מוצגים גם לספק. כתבו אותם באנגלית. את עלות הלינה הוסיפו ב״שירותים ותמחור״.
              </small>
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
                        dir="auto"
                        inputMode={key === "nights" ? "numeric" : "text"}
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
          <div hidden={tab !== 2} className="tw-stack">
            <Items d={d} patch={patch} cat={cat} save={save} chosen={chosen} />
          </div>
        </>
      )}
      {!editable && <Responses deal={t} cat={cat} run={run} />}
      <section hidden={editable && tab !== 2 && !(chosen && tab === 3)} className="tw-panel">
        <div className="tw-row">
          <h3>{t.phase === "request" ? "אומדן לפני בחירת ספק" : "תמחור פנימי"}</h3>
          <small>גלוי לצוות בלבד · כל המחירים בדולרים</small>
        </div>
        {editable && tab === 2 && (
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
      {chosen && tab === 2 && (
        <details className="tw-panel">
          <summary>הצעת הספק שנבחרה ומסמכים קודמים</summary>
          <Responses deal={t} cat={cat} run={run} />
        </details>
      )}
      {chosen && (
        <section hidden={tab !== 3} className="tw-panel">
          <h3>הכנת הצעה למטיילים</h3>
          <small>
            המטיילים יראו את הסכום הכולל. תוכלו לבחור להציג גם את מחירי המכירה של כל שירות.
          </small>
          <label>
            תנאי תשלום, ביטול ומה כלול
            <textarea value={d.terms} rows={5} onChange={(e) => patch({ terms: e.target.value })} />
          </label>
          <div className="tw-flex">
            <label>
              תוקף בימים (1 עד 90)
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
              {preview ? "סגירת התצוגה" : "תצוגה מקדימה"}
            </button>
          </div>
          {preview && offerOk && <TripDocument data={file} />}
        </section>
      )}
      {draft && (
        <section hidden={tab !== 3} className="tw-panel">
          <h3>מה לשלוח לספקים?</h3>
          <label>
            מועדים באנגלית לספק (רשות)
            <input
              dir="ltr"
              value={d.vendorDates ?? ""}
              placeholder={d.dates || "October 2027"}
              onChange={(e) => patch({ vendorDates: e.target.value })}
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

          <h4>בחירת ספקים לבקשת מחיר</h4>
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
            כל ספק יקבל בקשה לכל השירותים ויראה רק את המחירים שלו. בשלב הזה מכינים קישורים בלבד. אחר
            כך בוחרים איך לשלוח אותם.
          </p>
        </section>
      )}
      {editable && (
        <>
          {tab === 3 && (
            <section className="tw-panel tw-summary">
              <h3>{offerOk ? "הכול מוכן לבדיקה" : "מה נשאר להשלים?"}</h3>
              {missing.map(
                (g, i) =>
                  g.length > 0 && (
                    <button key={i} onClick={() => go(i)}>
                      <strong>{titles[i]}</strong> {g.join(" · ")} <ArrowLeft size={16} />
                    </button>
                  ),
              )}
              {offerOk && (
                <p>
                  {draft ? (
                    <>
                      {d.items.length === 1 ? "שירות אחד" : d.items.length + " שירותים"} ·{" "}
                      {d.pax === 1 ? "מטייל אחד" : d.pax + " מטיילים"} ·{" "}
                      {picks.length === 1
                        ? "קישור אישי לספק אחד"
                        : "קישור אישי לכל אחד מ־" + picks.length + " הספקים"}
                    </>
                  ) : (
                    "לפני השיתוף בדקו את ההצעה בתצוגה המקדימה. הפקת הקישור לא שולחת הודעה."
                  )}
                </p>
              )}
            </section>
          )}
          <div className="tw-bar">
            <small role="status">
              {dirty ? "שינויים שטרם נשמרו" : fetching ? "טוענים מסלול…" : "כל השינויים נשמרו"}
            </small>
            <button
              disabled={!dirty || fetching}
              onClick={() => void run("save", { doc: { ...d, picks, validity: days } })}
            >
              <Save size={16} />
              שמירת עסקה
            </button>
            {tab > 0 && (
              <button onClick={() => go(tab - 1)}>
                <ArrowRight size={16} />
                הקודם
              </button>
            )}
            {tab < 3 ? (
              <button className="tw-main" onClick={() => go(tab + 1)}>
                {titles[tab + 1]} <ArrowLeft size={16} />
              </button>
            ) : !offerOk ? (
              <button className="tw-main" onClick={() => go(firstGap)}>
                השלמת פרטים
                <ArrowLeft size={16} />
              </button>
            ) : dirty ? (
              <small>שמרו את העסקה כדי להפיק קישור.</small>
            ) : draft ? (
              <button
                className="tw-main"
                disabled={fetching}
                onClick={() => void run("request", { suppliers: picks })}
              >
                הפקת קישורים לספקים
                <ArrowLeft size={16} />
              </button>
            ) : (
              <button
                className="tw-main"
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
        </>
      )}
      {t.phase !== "won" && (
        <div className="tw-row tw-secondary">
          {!draft && (
            <button
              disabled={dirty}
              onClick={() => {
                if (confirm("לחזור לטיוטה ולבטל את כל הקישורים והאישורים הקיימים?"))
                  void run("revise");
              }}
            >
              {t.phase === "closed" ? "פתיחה מחדש" : "חזרה לעריכה"}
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
