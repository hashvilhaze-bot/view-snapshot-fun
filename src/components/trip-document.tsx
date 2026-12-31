import { useRef, useState } from "react";
import { Printer, MapPin, Users, CalendarDays, CheckCircle2 } from "lucide-react";
import { usd, cents, type Answer, type TripFile } from "@/lib/trips";
import "./trip-document.css";
export function TripDocument({
  data: d,
  onReply,
}: {
  data: TripFile;
  onReply?: (a: Answer) => Promise<void>;
}) {
  const vendor = d.kind === "supplier",
    won = d.phase === "won",
    book = d.phase === "booking";
  const [tab, setTab] = useState(0),
    [note, setNote] = useState(""),
    [sending, busy] = useState(false),
    [error, warn] = useState("");
  const [prices, setPrices] = useState(() =>
    d.lines.map((l) => (l.cost == null ? "" : String(l.cost / 100))),
  );
  const [signed, sign] = useState(false);
  const t = (en: string, he: string) => (vendor ? en : he);
  const status = won
    ? t("Booking confirmation", "אישור הזמנה")
    : book
      ? t("Booking request", "הבחירה שלכם התקבלה")
      : vendor
        ? d.response
          ? "Your quote"
          : "Trip request"
        : "הצעת מחיר";
  const reply = book && vendor ? d.response?.booking : d.response;
  const canAnswer = !!onReply && !won && !reply && (!book || vendor);
  const canPrice = vendor && !book && !won && !d.response;
  const nav = useRef<HTMLElement>(null);
  function advance() {
    setTab(tab + 1);
    requestAnimationFrame(() => {
      nav.current?.querySelectorAll("button")[tab + 1]?.focus({ preventScroll: true });
      nav.current?.scrollIntoView({ block: "start" });
    });
  }
  const costs = prices.map(cents);
  const missing = costs.filter((c) => c === null).length;
  const unitNames = {
    person: "traveller",
    roomNight: "room night",
    day: "day",
    guideDay: "guide day",
    vehicle: "vehicle",
    group: "group",
    other: "unit",
  };
  const date = (s: string) =>
    new Date(s).toLocaleDateString(vendor ? "en-GB" : "he-IL", { timeZone: "Asia/Jerusalem" });
  async function send(action: string) {
    if (!canAnswer || sending) return;
    if (action === "quote" && missing)
      return warn("Enter a valid unit price for every service in USD.");
    if (action === "changes" && !note.trim())
      return warn(t("Please describe the requested changes.", "כתבו מה תרצו לשנות."));
    if (!signed && action !== "decline" && action !== "changes")
      return warn(
        t("Please check the confirmation box.", "סמנו שקראתם את ההצעה ואת התנאים כדי לאשר."),
      );
    busy(true);
    warn("");
    try {
      await onReply!({ action, note, ...(action === "quote" ? { costs: costs as number[] } : {}) });
    } catch {
      warn(
        t(
          "Unable to save. Refresh the link to check its status.",
          "האישור לא נשמר. רעננו את הקישור כדי לבדוק אם ההצעה עדיין בתוקף.",
        ),
      );
    } finally {
      busy(false);
    }
  }
  return (
    <article className="trip-file" dir={vendor ? "ltr" : "rtl"} lang={vendor ? "en" : "he"}>
      <header>
        <img src="/brand/hashvil-logo.svg" alt={t("Hashvil Haze", "השביל הזה")} />
        {onReply && (
          <button className="tp-print" onClick={() => window.print()}>
            <Printer size={17} />
            {t("Print / Save PDF", "הדפסה ושמירה כקובץ PDF")}
          </button>
        )}
      </header>
      <div className="tp-cover">
        <strong>
          {status} · #{d.id}
        </strong>
        <h1>{vendor ? "Himalayan journey" : d.title}</h1>
        {!vendor && <p>{d.name}</p>}
        <div>
          <span>
            <CalendarDays size={18} />
            {d.dates}
          </span>
          <span>
            <Users size={18} />
            {d.pax} {t("travellers", "מטיילים")}
          </span>
        </div>
      </div>
      {won ? (
        <p className="tp-ok">
          <CheckCircle2 />
          {t("Confirmed on ", "ההזמנה אושרה בתאריך ")} {date(d.confirmed || d.expires)}
        </p>
      ) : (
        <p className="tp-date">
          {t("Link valid until ", "הקישור בתוקף עד ")} {date(d.expires)}
        </p>
      )}
      {!vendor && canAnswer && tab < 2 && (
        <p className="tp-tip">לאישור ההצעה או לבקשת שינויים, עברו ל״מחיר ותנאים״.</p>
      )}
      {!vendor && (
        <nav ref={nav} aria-label="חלקי ההצעה">
          {["מסלול הטיול", "מלונות ולינה", "מחיר ותנאים"].map((n, i) => (
            <button key={i} aria-pressed={i === tab} onClick={() => setTab(i)}>
              {n}
            </button>
          ))}
        </nav>
      )}
      <section className={vendor || tab === 0 ? "" : "tp-away"}>
        <h2>{t("Requested itinerary", "מסלול הטיול")}</h2>
        <div className="tp-text">
          {d.itinerary.split(/\n+(?=יום \d+|Day \d+)/i).map((part, i) => {
            const [title, ...lines] = part.split("\n");
            return /^(יום|Day) \d+/i.test(part) ? (
              <div className="tp-day" key={i}>
                <h3>{title}</h3>
                <p>{lines.join("\n")}</p>
              </div>
            ) : (
              <p key={i}>{part}</p>
            );
          })}
        </div>
      </section>
      {(d.hotels.length > 0 || !vendor) && (
        <section className={vendor || tab === 1 ? "" : "tp-away"}>
          <h2>{t("Accommodation", "מלונות ולינה")}</h2>
          {!d.hotels.length && <p>אין פירוט מלונות בהצעה הזו.</p>}
          {d.hotels.map((h, i) => (
            <div key={i} className="tp-stay">
              <h3>{h.name}</h3>
              <p>
                <MapPin size={16} /> {h.city} · {h.nights} {t("nights", "לילות")}{" "}
                {h.stars && " · " + h.stars + "★"}{" "}
                {h.rating && " · " + t("Guest rating ", "דירוג אורחים ") + h.rating}
              </p>
              {/^https?:\/\//i.test(h.url) && (
                <a href={h.url} target="_blank" rel="noopener noreferrer">
                  {t("Hotel website", "לאתר המלון")}
                </a>
              )}
            </div>
          ))}
        </section>
      )}
      <section className={vendor || tab === 2 ? "" : "tp-away"}>
        <h2>{t("Services and rates in USD", "מחיר ותנאים")}</h2>
        {canPrice && onReply && (
          <p className="tp-tip">
            Review the quantities and enter a unit rate for each service. The total updates as you
            type.
          </p>
        )}
        {d.lines.map((l, i) => (
          <div key={i} className="tp-line">
            <span>
              {l.name}
              {vendor && (
                <small>
                  {l.qty} × {unitNames[l.unit]}
                </small>
              )}
            </span>
            {canPrice && onReply ? (
              <label>
                USD per {unitNames[l.unit]}
                <input
                  aria-label={l.name + " · USD per " + unitNames[l.unit]}
                  inputMode="decimal"
                  placeholder="Unit rate"
                  aria-invalid={!!prices[i] && costs[i] === null}
                  value={prices[i]}
                  onChange={(e) => setPrices(prices.map((v, j) => (i === j ? e.target.value : v)))}
                />
                {l.qty > 1 && costs[i] != null && (
                  <small>
                    Subtotal <bdi>{usd(costs[i] * l.qty)}</bdi>
                  </small>
                )}
              </label>
            ) : (
              <bdi>{usd(vendor ? (d.response?.costs?.[i] ?? l.cost) : l.amount)}</bdi>
            )}
          </div>
        ))}
        {!vendor ? (
          <>
            <strong className="tp-total">
              מחיר כולל לכל המטיילים <bdi>{usd(d.total)}</bdi>
            </strong>
            <div className="tp-text">{d.terms}</div>
          </>
        ) : (
          <>
            {canPrice && onReply && (
              <div aria-live="polite">
                {missing ? (
                  <p>
                    {missing === 1 ? "1 unit rate needed" : missing + " unit rates needed"} to
                    calculate the total.
                  </p>
                ) : (
                  <strong className="tp-total">
                    Total{" "}
                    <bdi>
                      {usd(
                        costs.reduce<number>((sum, c, i) => sum + (c ?? 0) * d.lines[i]!.qty, 0),
                      )}
                    </bdi>
                  </strong>
                )}
              </div>
            )}
            {d.response?.costs && (
              <strong className="tp-total">
                Total{" "}
                <bdi>{usd(d.response.costs.reduce((s, c, i) => s + c * d.lines[i]!.qty, 0))}</bdi>
              </strong>
            )}
            {d.response?.note && <p className="tp-text">Your note: {d.response.note}</p>}
          </>
        )}
      </section>
      {reply && !won && (
        <div role="status" className="tp-ok">
          {reply.action === "changes"
            ? t("Change request received.", "קיבלנו את הבקשה לשינויים. אוהד יחזור אליכם.")
            : reply.action === "decline"
              ? "The request was declined."
              : t(
                  "Your response has been received.",
                  "תודה, הבחירה שלכם נשמרה. ממתינים לאישור ההזמנה מהספק.",
                )}
        </div>
      )}
      {canAnswer && (vendor || tab === 2) && (
        <section className="tp-reply">
          <h2>{t("Your response", "איך תרצו להמשיך?")}</h2>
          <label>
            {t("Notes, inclusions or proposed changes", "הערות או שינויים שתרצו לבקש")}
            <textarea
              rows={3}
              maxLength={3000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {!vendor && (
            <p>
              כדי לבקש שינוי, כתבו מה תרצו לשנות ולחצו על ״בקשת שינויים״. אפשר להשאיר את תיבת האישור
              ריקה.
            </p>
          )}
          <label className="tp-check">
            <input type="checkbox" checked={signed} onChange={(e) => sign(e.target.checked)} />
            {t(
              book
                ? "I confirm the booking at the agreed rates."
                : "I have reviewed all quantities and rates.",
              "קראתי את המסלול, המחיר והתנאים ואני מאשר/ת את ההצעה.",
            )}
          </label>
          {error && <p role="alert">{error}</p>}
          <div>
            <button
              disabled={sending}
              onClick={() => void send(vendor ? (book ? "confirm" : "quote") : "accept")}
            >
              {t(book ? "Confirm booking" : "Submit quote", "אישור ההצעה")}
            </button>
            <button disabled={sending} onClick={() => void send(canPrice ? "decline" : "changes")}>
              {t(canPrice ? "Decline" : "Request changes", "בקשת שינויים")}
            </button>
          </div>
        </section>
      )}
      {!vendor && tab < 2 && (
        <button className="tp-next" onClick={advance}>
          {tab === 0 ? "להמשך למלונות ולינה" : "למחיר ולתנאים"}
        </button>
      )}
    </article>
  );
}
