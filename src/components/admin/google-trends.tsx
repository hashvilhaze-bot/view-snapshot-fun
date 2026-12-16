import {
  LineChart,
  Line,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  Activity,
  MousePointerClick,
  Eye,
  Footprints,
  Send,
  Phone,
  MessageCircle,
  Compass,
  type LucideIcon,
} from "lucide-react";
import { events, type Daily, type Metric } from "@/lib/google-reports";
import { downloadReport } from "@/lib/lead-export";
import "./google-trends.css";

const metrics: Record<Metric, [string, LucideIcon, string]> = {
  views: ["צפיות בעמודים", Eye, "כל פתיחה של עמוד נספרת, גם כשחוזרים לאותו עמוד."],
  sessions: ["ביקורים באתר", Footprints, "ביקור אחד יכול לכלול כמה צפיות בעמודים שונים."],
  clicks: ["קליקים מחיפוש", MousePointerClick, "לחיצות שהובילו לאתר מתוצאות החיפוש הרגילות בגוגל."],
  impressions: ["הופעות בחיפוש", Activity, "מספר הפעמים שבהן האתר הופיע בתוצאות החיפוש של גוגל."],
  generate_lead: [
    "טפסים שהתקבלו",
    Send,
    "טפסים שהתקבלו באתר אחרי אישור מדידה. את כל הפניות תמצאו בניהול הלידים.",
  ],
  whatsapp_click: [
    "לחיצות לוואטסאפ",
    MessageCircle,
    "פתיחת קישור לוואטסאפ של אוהד. אי אפשר לדעת מהלחיצה אם נשלחה הודעה.",
  ],
  phone_click: [
    "לחיצות לטלפון",
    Phone,
    "לחיצה על מספר הטלפון של אוהד. אין בכך אישור שהשיחה התקיימה.",
  ],
  questionnaire_complete: [
    "שאלונים שהושלמו",
    Compass,
    "מספר הפעמים שבהן הגיעו לתוצאות שאלון ההכוונה.",
  ],
};
const overview: Metric[] = ["views", "sessions", "clicks", "impressions"];
const fmt = (n?: number) => (n === undefined ? "—" : n.toLocaleString("he-IL"));
const date = (d: string) => d.split("-").reverse().join(".");
const period = (d: Daily[]) => date(d[0]!.date) + " – " + date(d[d.length - 1]!.date);
function total(data: Daily[], key: Metric) {
  const present = data.flatMap((d) => (d[key] === undefined ? [] : [d[key]]));
  return present.length ? present.reduce((sum, n) => sum + n, 0) : undefined;
}
function change(a?: number, b?: number) {
  if (a === undefined || b === undefined) return "";
  if (a === b) return "ללא שינוי";
  if (!b) return "קודם נמדדו 0";
  const delta = (100 * (a - b)) / b;
  return (
    (delta > 0 ? "עלייה של " : "ירידה של ") +
    Math.abs(delta).toLocaleString("he-IL", { maximumFractionDigits: 1 }) +
    "%"
  );
}
export function GoogleTrends({
  daily,
  days,
  metric,
  setSelected,
  compare,
  setCompare,
}: {
  daily: Daily[];
  days: number;
  metric: Metric | undefined;
  setSelected: (metric: Metric) => void;
  compare: boolean;
  setCompare: (value: boolean) => void;
}) {
  const selected = metric ?? overview.find((k) => daily.some((d) => d[k] !== undefined)) ?? "views";
  if (daily.length !== days * 2) return null;
  const prev = daily.slice(0, days),
    current = daily.slice(days);
  const isAction = events.some((k) => k === selected);
  const search = selected === "clicks" || selected === "impressions";
  const keys = isAction ? events : overview;
  const [label, , description] = metrics[selected];
  const now = total(current, selected),
    before = total(prev, selected);
  const hasPrevious = before !== undefined;
  const points = current.map((d, i) => ({
    day: date(d.date),
    priorDay: date(prev[i]!.date),
    value: d[selected] ?? null,
    prior: prev[i]![selected] ?? null,
  }));
  const partial = current.some((d) => d[selected] === undefined);
  const showPrevious = compare && hasPrevious;
  return (
    <section className="ops-panel google-trends" aria-label="מגמות בנתוני Google">
      <div className="ops-head">
        <div className="trend-mode" role="group" aria-label="קבוצת מדדים">
          <button
            type="button"
            aria-pressed={!isAction}
            onClick={() =>
              setSelected(overview.find((k) => daily.some((d) => d[k] !== undefined)) ?? "views")
            }
          >
            תנועה וחיפוש
          </button>
          <button
            type="button"
            aria-pressed={isAction}
            onClick={() => setSelected("generate_lead")}
          >
            פעולות באתר
          </button>
        </div>
        <strong>
          <bdi dir="ltr">{period(current)}</bdi>
        </strong>
      </div>
      <div className="trend-tabs" role="group" aria-label="בחירת מדד לגרף">
        {keys.map((k) => {
          const [name, Icon] = metrics[k];
          const value = total(current, k),
            previous = total(prev, k);
          const full =
            current.every((d) => d[k] !== undefined) && prev.every((d) => d[k] !== undefined);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={selected === k}
              onClick={() => setSelected(k)}
            >
              <span>
                <Icon size={18} aria-hidden="true" />
                {name}
              </span>
              <strong>
                <bdi>{fmt(value)}</bdi>
              </strong>
              <small>
                {value === undefined
                  ? "אין נתונים"
                  : !compare
                    ? ""
                    : full
                      ? change(value, previous)
                      : previous === undefined
                        ? "אין נתוני השוואה"
                        : "נתונים חלקיים"}
              </small>
            </button>
          );
        })}
      </div>
      <div className="ops-head">
        <div aria-live="polite">
          <h3>{label}</h3>
          <small dir="ltr">{search ? "Google Search Console" : "Google Analytics 4"}</small>
        </div>
        {now !== undefined && hasPrevious && (
          <label className="ops-check">
            <input
              type="checkbox"
              checked={compare}
              onChange={(e) => setCompare(e.target.checked)}
            />
            השוואה לתקופה הקודמת
          </label>
        )}
      </div>
      <p>{description}</p>
      {now === undefined ? (
        <div className="trend-wait" role="status">
          אין עדיין נתונים למדד הזה בתקופה שנבחרה. הגרף יתמלא כשיגיעו נתונים מ־Google.
        </div>
      ) : (
        <>
          <div className="trend-legend">
            <span>
              תקופה נבחרת <bdi dir="ltr">{period(current)}</bdi> <b>{fmt(now)}</b>
            </span>
            {showPrevious && (
              <span>
                תקופה קודמת <bdi dir="ltr">{period(prev)}</bdi> <b>{fmt(before)}</b>
              </span>
            )}
          </div>
          <div
            dir="ltr"
            className="trend-plot"
            role="group"
            aria-label={label + " לפי יום. כל הערכים זמינים בטבלה שמתחת לגרף."}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={points}
                margin={{ left: 0, right: 18, top: 12, bottom: 0 }}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} stroke="#dce5e8" strokeDasharray="3 4" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={9}
                  tickFormatter={(s: string) => s.slice(0, 5)}
                  minTickGap={25}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  width={52}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(n: number) => n.toLocaleString("en", { notation: "compact" })}
                />
                <Tooltip
                  filterNull={false}
                  isAnimationActive={false}
                  content={({ label: day, active }) => {
                    const p = active ? points.find((point) => point.day === day) : null;
                    return p ? (
                      <div className="trend-tip" dir="rtl">
                        <b>{label}</b>
                        <span>
                          <bdi>{p.day}</bdi> · {fmt(p.value ?? undefined)}
                        </span>
                        {showPrevious && (
                          <span>
                            <bdi>{p.priorDay}</bdi> · {fmt(p.prior ?? undefined)}
                          </span>
                        )}
                      </div>
                    ) : null;
                  }}
                />
                {showPrevious && (
                  <Line
                    name="תקופה קודמת"
                    dataKey="prior"
                    stroke="#a84a19"
                    strokeWidth={2.3}
                    strokeDasharray="6 5"
                    dot={{ r: days > 30 ? 1.3 : 2.2 }}
                    isAnimationActive={false}
                  />
                )}
                <Line
                  name={label}
                  dataKey="value"
                  stroke="#175470"
                  strokeWidth={2.8}
                  dot={{ r: days > 30 ? 1.4 : 2.4 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {partial && (
            <small>הסיכום כולל רק ימים שדווחו. פער בקו או סימן ״—״ מציינים יום ללא נתונים.</small>
          )}
          {!hasPrevious && compare && (
            <small>
              {search && days === 365
                ? "להשוואה בחיפוש בחרו תקופה קצרה משנה."
                : "אין עדיין נתונים להשוואה בתקופה הקודמת."}
            </small>
          )}
          <details>
            <summary>נתונים יומיים בטבלה</summary>
            <div className="ops-scroll">
              <table>
                <caption>{label}</caption>
                <thead>
                  <tr>
                    <th>תאריך</th>
                    <th>כמות</th>
                    {showPrevious && (
                      <>
                        <th>תאריך קודם</th>
                        <th>כמות קודמת</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.day}>
                      <th scope="row">{p.day}</th>
                      <td>{fmt(p.value ?? undefined)}</td>
                      {showPrevious && (
                        <>
                          <td>{p.priorDay}</td>
                          <td>{fmt(p.prior ?? undefined)}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
          <button
            className="p-link"
            onClick={() =>
              downloadReport("daily-" + selected + "-" + days + "d", [
                ["תאריך", label, ...(showPrevious ? ["תאריך קודם", "כמות קודמת"] : [])],
                ...points.map((p) => [
                  p.day,
                  p.value,
                  ...(showPrevious ? [p.priorDay, p.prior] : []),
                ]),
              ])
            }
          >
            ייצוא הגרף ל־CSV
          </button>
        </>
      )}
      <small>
        {search
          ? "נתוני החיפוש מוצגים לאחר העיבוד בגוגל, לפי שעון החוף המערבי בארה״ב. הסיכום לאתר עשוי להיות שונה מסכום העמודים."
          : "המדידה באתר תלויה בהסכמת הגולשים. עיבוד הנתונים ב־Google עשוי לקחת זמן."}
      </small>
    </section>
  );
}
