import { LivePage } from "@/components/live-page";
import { FormHoneypot, PhoneInput, PrivacyConsent } from "@/components/contact-fields";
import { validateFormPhones } from "@/lib/lead-phone";
import { FormVerification } from "@/components/form-verification";
import { managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Accordion, Card, PageHero, Section, WhatsappButton } from "@/components/page";
import { useAuth } from "@/hooks/use-auth";
import { publishedCatalog } from "@/lib/published-catalog";
import { leadLimitMessage, useLeadSubmission, type LeadResult } from "@/lib/leads";
import { readTripContext, type SelectedItem, type TripContext } from "@/lib/trip-context";

/**
 * The quote route accepts its starting point in the URL as well as in session
 * context. That matters: a visitor who taps a trek CTA in the first fraction of
 * a second after the page loads (before React attached its handler) still
 * arrives here with the trek pre-selected, because the href itself carries it.
 */
type QuoteSearch = {
  trek?: string | undefined;
  experience?: string | undefined;
  source?: string | undefined;
};

const str = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

export const Route = createFileRoute("/quote")({
  component: QuotePage,
  validateSearch: (search: Record<string, unknown>): QuoteSearch => ({
    trek: str(search["trek"]),
    experience: str(search["experience"]),
    source: str(search["source"]),
  }),
  head: ({ match }) =>
    managedMeta(
      match.context.cms,
      "בקשת הצעה לטיול בהימלאיה | השביל הזה",
      "ספרו לי מה תרצו לחוות בהימלאיה, מי מטייל ומתי תרצו לצאת. אחזור אליכם עם הצעה לטיול.",
      "/quote",
      "website",
      undefined,
      {
        title: "בקשת הצעה לטיול בהימלאיה",
        description: "ספרו לי מה תרצו לחוות בהימלאיה ואחזור אליכם עם הצעה לטיול.",
      },
    ),
});

const field =
  "mt-1.5 w-full rounded-xl bg-parchment px-4 py-3 text-[0.9375rem] text-ink ring-1 ring-ink/10 outline-none placeholder:text-ink/35 focus:ring-2 focus:ring-saffron/60";
const label = "text-[0.8125rem] font-medium text-ink/80";

const SOURCE_INTRO: Record<string, { kicker: string; title: string; lead: string }> = {
  match: {
    kicker: "עוד רגע מסיימים",
    title: "בואו נמשיך מהשאלון",
    lead: "הבחירות שלכם מהשאלון כבר כאן. הוסיפו את פרטי הקשר שלכם כדי שאוכל לחזור אליכם.",
  },
  "trek-page": {
    kicker: "בקשת הצעה",
    title: "המסלול שבחרתם כבר בטופס",
    lead: "ספרו לי מי נוסע ומתי תרצו לצאת.",
  },
  "experience-page": {
    kicker: "בקשת הצעה",
    title: "החוויה שבחרתם כבר בטופס",
    lead: "ספרו לי מי נוסע ומתי תרצו לצאת.",
  },
  comparison: {
    kicker: "בקשת הצעה",
    title: "המסלולים שהשוויתם כבר בטופס",
    lead: "ספרו לי מי נוסע ומתי תרצו לצאת.",
  },
  "direct-selection": {
    kicker: "בקשת הצעה",
    title: "בואו נתכנן את הטיול שלכם",
    lead: "ספרו לי מי מטייל ומתי תרצו לצאת. אפשר לסמן כמה מסלולים וחוויות שמסקרנים אתכם.",
  },
};

/** How the already-made choice is presented back. Not a cart. */
const SELECTED_LABEL: Record<string, string> = {
  "trek-page": "בונים טיול סביב",
  "experience-page": "הבקשה כוללת",
  comparison: "המסלולים שבחרתם",
  match: "מה שסימנתם",
  "direct-selection": "מה שבחרתם",
};

function QuotePage() {
  const tree = useNativePage();
  return <LivePage>{tree}</LivePage>;
}
function useNativePage() {
  const { cms, item } = Route.useRouteContext();
  const copy = item?.doc.presentation?.interfaceText ?? {};
  const { choices } = publishedCatalog(cms),
    redirects = cms.library ?? {};
  const trekItems = choices.filter((i) => i.kind === "trek"),
    experienceItems = choices.filter((i) => i.kind === "experience");
  const { submitLead, attempt } = useLeadSubmission("quote");
  const search = Route.useSearch();
  const { user, name: authName } = useAuth();
  const [state, setState] = useState<"idle" | "sending" | LeadResult>("idle");
  const [context, setContext] = useState<TripContext | null>(null);
  const [selected, setSelected] = useState<SelectedItem[]>([]);
  const [urlSource, setUrlSource] = useState<string | null>(null);
  const [form, setForm] = useState({
    dates: "",
    travelers: "",
    note: "",
    name: "",
    phone: "",
    email: "",
  });

  // Whatever the visitor already told us elsewhere — never ask for it twice.
  // The URL wins over stored session context: it describes the link that was
  // just clicked, while the stored context may be from an earlier visit.
  useEffect(() => {
    function resolveChoice(kind: SelectedItem["kind"], slug?: string) {
      if (!slug) return undefined;
      const prefix = kind === "trek" ? "/treks/" : "/experiences/";
      const current = redirects[prefix + slug]?.to?.split("/").pop() ?? slug;
      return choices.find((item) => item.kind === kind && item.slug === current);
    }
    const saved = readTripContext();
    const ctx = saved
      ? {
          ...saved,
          selected: (saved.selected ?? []).flatMap((item) => {
            const found = resolveChoice(item.kind, item.slug);
            return found ? [{ kind: found.kind, slug: found.slug, name: found.name }] : [];
          }),
        }
      : null;
    const trek = resolveChoice("trek", search.trek),
      exp = resolveChoice("experience", search.experience);
    const urlWins = Boolean(trek || exp || search.source === "direct");

    if (ctx && !urlWins) {
      setContext(ctx);
      if (ctx.selected?.length) setSelected(ctx.selected);
      setForm((f) => ({ ...f, dates: f.dates || (ctx.time ?? "") }));
    }

    if (trek) {
      setUrlSource("trek-page");
      setSelected(
        ctx?.source === "trek-page" &&
          ctx.selected?.some((s) => s.slug === trek.slug && s.kind === "trek")
          ? ctx.selected
          : [{ kind: "trek", slug: trek.slug, name: trek.name }],
      );
      if (ctx?.source === "trek-page") setContext(ctx);
    } else if (exp) {
      setUrlSource("experience-page");
      setSelected(
        ctx?.source === "experience-page" &&
          ctx.selected?.some((s) => s.slug === exp.slug && s.kind === "experience")
          ? ctx.selected
          : [{ kind: "experience", slug: exp.slug, name: exp.name }],
      );
      if (ctx?.source === "experience-page") setContext(ctx);
    } else if (search.source === "direct") {
      setUrlSource("direct-selection");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accountEmail = user?.email;
  const accountName = user && authName && !authName.includes("@") ? authName : "";
  useEffect(() => {
    if (!accountEmail && !accountName) return;
    setForm((f) => {
      const name = f.name || accountName,
        email = f.email || accountEmail || "";
      return name === f.name && email === f.email ? f : { ...f, name, email };
    });
  }, [accountEmail, accountName]);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const source = (context?.source as string) || urlSource || "direct-selection";
  const intro = SOURCE_INTRO[source] ?? SOURCE_INTRO["direct-selection"]!;
  const isPicker = source === "direct-selection";

  const has = (kind: SelectedItem["kind"], slug: string) =>
    selected.some((s) => s.kind === kind && s.slug === slug);

  const toggle = (item: SelectedItem) =>
    setSelected((cur) =>
      cur.some((s) => s.kind === item.kind && s.slug === item.slug)
        ? cur.filter((s) => !(s.kind === item.kind && s.slug === item.slug))
        : [...cur, item],
    );

  const selectedText = selected.map((s) => s.name).join(", ");

  const waMessage = `היי אוהד, הגעתי דרך האתר השביל הזה ואשמח לקבל הצעה לטיול בהימלאיה.
מעניין אותי: ${selectedText || "—"}
תקופה: ${form.dates || "—"}
נוסעים: ${form.travelers || "—"}
${form.note ? `הערה: ${form.note}` : ""}${context?.summary ? `\nמה שעניתי בשאלון: ${context.summary}` : ""}
שם: ${form.name || "—"} · טלפון: ${form.phone || "—"}${form.email ? ` · מייל: ${form.email}` : ""}`;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const submittedForm = e.currentTarget as HTMLFormElement;
    if (
      !validateFormPhones(submittedForm) ||
      new FormData(submittedForm).get("privacyAccepted") !== "yes"
    )
      return;
    setState("sending");
    const result = await submitLead(
      {
        source: `quote-request:${source}`,
        ...form,
        privacyAccepted: "yes",
        interests: selectedText,
        selected: selected
          .map((s) => `${s.kind === "trek" ? "טרק" : "חוויה"}: ${s.name}`)
          .join(", "),
        considered: context?.considered?.join(", ") ?? "",
        quizAnswers: context?.summary ?? "",
        matchAnswers: context?.matchAnswers ? JSON.stringify(context.matchAnswers) : "",
        fitScores: context?.fitScores?.map((f) => `${f.name}: ${f.score}%`).join(", ") ?? "",
        contextSource: source,
        signedIn: user ? "yes" : "no",
      },
      submittedForm,
    );
    setState(result);
  }

  useEffect(() => {
    if (state !== "sent") return;
    const heading = document.querySelector<HTMLElement>("main h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }, [state]);

  if (state === "sent") {
    return (
      <>
        <PageHero
          managed={false}
          kicker="הבקשה התקבלה"
          title="תודה שכתבתם לי"
          lead="אחזור אליכם עם כיוון ראשוני והצעה."
          size="wide"
        />
        <Section size="wide" className="!pb-12">
          <Card>
            <p className="text-[0.9375rem] leading-relaxed text-ink/75">
              בינתיים אפשר להכיר את המסלולים ולקרוא עוד על נפאל במרכז הידע.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/treks"
                className="rounded-control bg-saffron px-5 py-3 text-[0.875rem] font-semibold text-parchment"
              >
                טרקים ומסלולים
              </Link>
              <Link
                to="/knowledge"
                className="rounded-control bg-parchment px-5 py-3 text-[0.875rem] font-medium text-ink ring-1 ring-ink/10"
              >
                מרכז ידע
              </Link>
            </div>
          </Card>
        </Section>
      </>
    );
  }

  return (
    <>
      <PageHero kicker={intro.kicker} title={intro.title} lead={intro.lead} size="wide" />

      {/* Already chosen — shown back plainly. Removable only where the visitor
          is actively building a list (direct selection). */}
      {selected.length > 0 && (
        <Section size="wide" className="!pb-2">
          <Card>
            <p className="text-[0.75rem] font-semibold tracking-wide text-saffron">
              {SELECTED_LABEL[source] ?? SELECTED_LABEL["direct-selection"]}
            </p>
            {isPicker ? (
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {selected.map((s) => (
                  <li key={`${s.kind}:${s.slug}`}>
                    <button
                      type="button"
                      onClick={() => toggle(s)}
                      aria-label={`להסיר את ${s.name}`}
                      className="rounded-control bg-saffron px-4 py-2.5 text-[0.84375rem] font-semibold text-parchment"
                    >
                      {s.name}
                      <span className="ms-2 opacity-70">✕</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 font-display text-[1.125rem] leading-snug font-bold">
                {selected.map((s) => s.name).join(" · ")}
              </p>
            )}
            {context?.summary && (
              <p className="mt-3 text-[0.84375rem] leading-relaxed text-ink/70">
                {context.summary}
              </p>
            )}
            {context?.considered?.length ? (
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink/80">
                <strong>כיוונים נוספים ששקלתם</strong> {context.considered.join(" · ")}
              </p>
            ) : null}
          </Card>
        </Section>
      )}

      {/* Direct selection happens here — no separate route, no cart. */}
      {isPicker && (
        <Section size="wide" title="מה מעניין אתכם?" className="!pb-2">
          <p className="text-[0.84375rem] leading-relaxed text-ink/70">
            אפשר לבחור כמה מסלולים וחוויות יחד.
          </p>
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-[0.75rem] font-semibold tracking-wide text-saffron">טרקים</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {trekItems.map((t) => {
                  const on = has("trek", t.slug);
                  return (
                    <button
                      key={t.slug}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle({ kind: "trek", slug: t.slug, name: t.name })}
                      className={`rounded-control px-4 py-2.5 text-[0.875rem] font-medium ring-1 transition-colors ${
                        on
                          ? "bg-saffron text-white ring-saffron"
                          : "bg-parchment text-ink/80 ring-ink/10"
                      }`}
                    >
                      {on && <span className="me-1.5">✓</span>}
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-[0.75rem] font-semibold tracking-wide text-saffron">חוויות</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {experienceItems.map((x) => {
                  const on = has("experience", x.slug);
                  return (
                    <button
                      key={x.slug}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle({ kind: "experience", slug: x.slug, name: x.name })}
                      className={`rounded-control px-4 py-2.5 text-[0.875rem] font-medium ring-1 transition-colors ${
                        on
                          ? "bg-saffron text-white ring-saffron"
                          : "bg-parchment text-ink/80 ring-ink/10"
                      }`}
                    >
                      {on && <span className="me-1.5">✓</span>}
                      {x.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Section>
      )}

      <Section size="wide" className="!pb-12">
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="dates">
                {copy["label.dates"] ?? "תאריכים או תקופה"}
              </label>
              <input
                id="dates"
                value={form.dates}
                onChange={set("dates")}
                placeholder={copy["hint.dates"] ?? "אוקטובר, או תאריכים מדויקים"}
                className={field}
              />
            </div>
            <div>
              <label className={label} htmlFor="travelers">
                {copy["label.travelers"] ?? "מספר נוסעים"}
              </label>
              <input
                id="travelers"
                value={form.travelers}
                onChange={set("travelers")}
                placeholder={copy["hint.travelers"] ?? "2"}
                className={field}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="name">
                {copy["label.name"] ?? "שם (חובה)"}
              </label>
              <input
                id="name"
                maxLength={160}
                autoComplete="name"
                required
                value={form.name}
                onChange={set("name")}
                className={field}
              />
            </div>
            <div>
              <label className={label} htmlFor="phone">
                {copy["label.phone"] ?? "טלפון (חובה)"}
              </label>
              <PhoneInput
                id="phone"
                name="phone"
                autoComplete="tel"
                required
                value={form.phone}
                onChange={set("phone")}
                className={field}
              />
            </div>
          </div>

          <div>
            <label className={label} htmlFor="email">
              מייל
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              maxLength={254}
              value={form.email}
              onChange={set("email")}
              className={field}
            />
          </div>
          <Accordion
            items={[
              {
                title: "פרטים נוספים (לא חובה)",
                content: (
                  <div className="space-y-4">
                    <div>
                      <label className={label} htmlFor="note">
                        {copy["label.note"] ?? "מה עוד כדאי שאדע?"}
                      </label>
                      <textarea
                        id="note"
                        rows={3}
                        value={form.note}
                        onChange={set("note")}
                        placeholder={
                          copy["hint.note"] ?? "ניסיון קודם, מגבלות, מה חשוב לכם שיהיה בטיול"
                        }
                        className={field}
                      />
                    </div>
                  </div>
                ),
              },
            ]}
          />

          <PrivacyConsent />
          <FormHoneypot />
          <div className="pt-1">
            <FormVerification attempt={attempt} />
            <button
              type="submit"
              aria-describedby="quote-privacy"
              disabled={state === "sending"}
              className="w-full rounded-control bg-saffron px-6 py-3.5 text-[0.9375rem] font-semibold text-parchment disabled:opacity-50 sm:w-auto"
            >
              {state === "sending" ? "שולח…" : (copy["submit"] ?? "שלחו בקשה להצעה")}
            </button>
          </div>

          <p id="quote-privacy" className="p-muted text-sm">
            אשתמש בפרטים ובבחירות שלכם כדי לחזור אליכם עם הצעה.{" "}
            <Link to="/privacy" className="p-link">
              מדיניות הפרטיות
            </Link>
          </p>
          {/* WhatsApp appears only as a technical fallback when sending fails. */}
          {(state === "failed" || state === "limited") && (
            <Card>
              <p role="alert" className="text-[0.875rem] leading-relaxed text-ink/75">
                {state === "limited"
                  ? leadLimitMessage
                  : "השליחה לא עברה. אפשר לנסות שוב, או לשלוח לי את הפרטים בוואטסאפ."}
              </p>
              <div className="mt-3">
                <WhatsappButton message={waMessage} label="לשלוח את הפרטים בוואטסאפ" />
              </div>
            </Card>
          )}
        </form>
      </Section>
    </>
  );
}
