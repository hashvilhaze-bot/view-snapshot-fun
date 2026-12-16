import { LivePage } from "@/components/live-page";
import { measureAction } from "@/lib/site-measurement";
import { publishedCatalog } from "@/lib/published-catalog";
import { managedMeta } from "@/lib/public-meta";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { Card, PageHero, Section } from "@/components/page";
import { INTEREST_TAGS } from "@/lib/catalog";
import {
  EXPERIENCE_OPTIONS,
  FITNESS_OPTIONS,
  PACE_OPTIONS,
  TIME_OPTIONS,
  needsFitnessQuestion,
  needsTrekQuestion,
  runMatch,
  type MatchAnswers,
} from "@/lib/match";
import { saveTripContext } from "@/lib/trip-context";

export const Route = createFileRoute("/match")({
  component: MatchPage,
  head: ({ match }) =>
    managedMeta(
      match.context.cms,
      "מה מתאים לי? — למצוא את השביל שלכם בנפאל | השביל הזה",
      "ענו על כמה שאלות קצרות על הקצב שלכם, הזמן שיש לכם ומה שמושך אתכם לנפאל. בסוף תראו אילו טרקים וחוויות יכולים להתאים לכם ולמה.",
      "/match",
      "website",
      undefined,
      {
        title: "מה מתאים לי? — למצוא את השביל שלכם בנפאל",
        description: "לא קטלוג. כמה שאלות, ואז כיוונים שמתאימים לימים ולקצב שלכם.",
      },
    ),
});

type StepId = "time" | "pace" | "interests" | "fitness" | "trekExperience";

const LABELS: Record<StepId, string> = {
  time: "כמה זמן יש לכם לטיול?",
  pace: "באיזה קצב אתם רוצים לטייל?",
  interests: "מה מעניין אתכם? אפשר לבחור כמה",
  fitness: "איך אתם מגדירים את הכושר שלכם?",
  trekExperience: "מה הניסיון שלכם בטרקים?",
};

function MatchPage() {
  const tree = useNativePage();
  return <LivePage>{tree}</LivePage>;
}
function useNativePage() {
  const { cms, item } = Route.useRouteContext(),
    copy = item?.doc.presentation?.interfaceText ?? {};
  const { choices } = publishedCatalog(cms);
  const navigate = useNavigate();
  const [answers, setAnswers] = useState<MatchAnswers>({ interests: [] });
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  // Conditional questions: only asked when the earlier answers make them relevant.
  const steps: StepId[] = useMemo(() => {
    const s: StepId[] = ["time", "pace", "interests"];
    if (needsFitnessQuestion(answers)) s.push("fitness");
    if (needsTrekQuestion(answers)) s.push("trekExperience");
    return s;
  }, [answers]);

  const current = steps[Math.min(step, steps.length - 1)]!;
  const total = steps.length;
  const screen = done ? "results" : current;
  const previousScreen = useRef(screen);
  useEffect(() => {
    if (previousScreen.current === screen) return;
    previousScreen.current = screen;
    if (done) measureAction("questionnaire_complete");
    const heading = document.querySelector<HTMLElement>(done ? "main h1" : "[data-match-question]");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    }
  }, [done, screen]);

  const { results } = useMemo(
    () => (done ? runMatch(answers, choices) : { results: [] }),
    [done, answers, choices],
  );

  const setSingle = (id: StepId, value: string) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    next();
  };

  const toggleInterest = (tag: string) =>
    setAnswers((a) => ({
      ...a,
      interests: a.interests.includes(tag)
        ? a.interests.filter((t) => t !== tag)
        : [...a.interests, tag],
    }));

  function next() {
    if (step + 1 >= total) setDone(true);
    else setStep(step + 1);
  }

  const answered =
    current === "interests" ? answers.interests.length > 0 : Boolean(answers[current]);

  const summary = [
    answers.time && `זמן: ${answers.time}`,
    answers.pace && `קצב: ${answers.pace}`,
    answers.interests.length > 0 && `מעניין אותם: ${answers.interests.join(", ")}`,
    answers.fitness && `כושר: ${answers.fitness}`,
    answers.trekExperience && `ניסיון בטרקים: ${answers.trekExperience}`,
  ]
    .filter(Boolean)
    .join(" · ");

  function toQuote() {
    const chosen = results.filter((r) => picked.includes(`${r.item.kind}:${r.item.slug}`));
    saveTripContext({
      source: "match",
      selected: chosen.map((r) => ({
        kind: r.item.kind,
        slug: r.item.slug,
        name: r.item.name,
      })),
      considered: results
        .filter((r) => !picked.includes(`${r.item.kind}:${r.item.slug}`))
        .map((r) => r.item.name),
      matchAnswers: {
        time: answers.time ?? "",
        pace: answers.pace ?? "",
        interests: answers.interests.join(", "),
        fitness: answers.fitness ?? "",
        trekExperience: answers.trekExperience ?? "",
      },
      fitScores: results.map((r) => ({ name: r.item.name, score: Math.round(r.score * 100) })),
      summary,
      directions: chosen.map((r) => r.item.name),
      ...(answers.time ? { time: answers.time } : {}),
    });
    void navigate({ to: "/quote" });
  }

  // ---------- RESULTS ----------
  if (done) {
    if (results.length === 0) {
      return (
        <>
          <PageHero
            managed={false}
            kicker="סיימנו את השאלות"
            title="בואו נחשוב על זה יחד"
            lead="לא מצאתי מסלול שמתאים לכל מה שסימנתם. ספרו לי מה הכי חשוב לכם בטיול ונחשוב יחד מה אפשר לשלב."
          />
          <Section size="wide" className="!pb-12">
            <Card>
              <p className="text-[0.875rem] leading-relaxed text-ink/70">{summary}</p>
              <button
                type="button"
                onClick={toQuote}
                className="mt-4 rounded-control bg-saffron px-6 py-3.5 text-[0.9375rem] font-semibold text-parchment"
              >
                להמשך לטופס
              </button>
            </Card>
          </Section>
        </>
      );
    }

    return (
      <>
        <PageHero
          size="wide"
          managed={false}
          kicker="סיימנו את השאלות"
          title="הכיוונים שמתאימים למה שסימנתם"
          lead="סמנו מה תרצו לכלול בבקשה. שאר ההצעות יופיעו בטופס כרקע לשיחה."
        />

        <Section size="wide" className="!pt-4">
          <p className="text-[0.84375rem] leading-relaxed text-ink/70">{summary}</p>
        </Section>

        <Section size="wide" className="!pt-3 !pb-4">
          <div className="grid gap-3 lg:grid-cols-2">
            {results.map((r, i) => {
              const key = `${r.item.kind}:${r.item.slug}`;
              const on = picked.includes(key);
              return (
                <Card
                  key={key}
                  className={`transition-colors ${on ? "ring-2 ring-saffron" : ""} ${
                    i === 0 ? "border-saffron/40" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-saffron/12 px-2.5 py-1 text-[0.6875rem] font-semibold text-saffron">
                      {r.item.kind === "trek" ? "טרק" : "חוויה"}
                    </span>
                    {i === 0 && (
                      <span className="text-[0.6875rem] font-semibold text-ink/80">
                        ההתאמה הגבוהה ביותר
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-display text-[1.1875rem] font-bold">{r.item.name}</p>
                  <p className="mt-0.5 text-[0.78125rem] text-ink/80">{r.item.meta}</p>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-ink/70">
                    {r.item.teaser}
                  </p>
                  {r.reasons.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5">
                      {r.reasons.map((reason) => (
                        <li
                          key={reason}
                          className="flex gap-2 text-[0.8125rem] leading-relaxed text-ink/80"
                        >
                          <span className="font-bold text-saffron">·</span>
                          {reason}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setPicked((cur) =>
                          cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key],
                        )
                      }
                      className={`rounded-control px-4 py-2.5 text-[0.84375rem] font-semibold ring-1 transition-colors ${
                        on
                          ? "bg-saffron text-white ring-saffron"
                          : "bg-parchment text-ink/80 ring-ink/10"
                      }`}
                    >
                      {on ? "✓ נבחר" : "מסקרן אותי"}
                    </button>
                    <Link
                      to={r.item.kind === "trek" ? "/treks/$slug" : "/experiences/$slug"}
                      params={{ slug: r.item.slug }}
                      className="text-[0.8125rem] font-semibold text-saffron"
                    >
                      פרטים ←
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </Section>

        <Section size="wide" className="!pt-2 !pb-12">
          <button
            type="button"
            onClick={toQuote}
            disabled={picked.length === 0}
            className="rounded-control bg-saffron px-6 py-3.5 text-[0.9375rem] font-semibold text-parchment disabled:opacity-45"
          >
            {picked.length > 1 ? "לקבלת הצעה לכיוונים שבחרתי" : "לקבלת הצעה לכיוון שבחרתי"}
          </button>
          <p className="mt-2.5 text-[0.8125rem] text-ink/80">
            {picked.length === 0
              ? "בחרו לפחות כיוון אחד כדי להמשיך."
              : "שאר ההצעות יעזרו לי להבין מה עוד שקלתם."}
          </p>
        </Section>
      </>
    );
  }

  // ---------- QUESTIONS ----------
  const options: readonly string[] =
    current === "time"
      ? TIME_OPTIONS
      : current === "pace"
        ? PACE_OPTIONS
        : current === "interests"
          ? INTEREST_TAGS
          : current === "fitness"
            ? FITNESS_OPTIONS
            : EXPERIENCE_OPTIONS;

  return (
    <>
      <PageHero
        size="wide"
        kicker="מה מתאים לי?"
        title="בואו נמצא את השביל שלכם"
        lead="ענו על כמה שאלות קצרות וגלו אילו טרקים וחוויות בנפאל יכולים להתאים לכם."
      />

      <Section size="wide" className="!pt-4 !pb-12">
        <p className="text-[0.78125rem] font-medium tracking-wide text-ink/80 sm:text-[0.875rem]">
          שאלה {Math.min(step + 1, total)} מתוך {total}
          {current !== "interests" &&
            (step + 1 === total
              ? " · בחירה בתשובה מציגה את התוצאות"
              : " · בחירה בתשובה מעבירה לשאלה הבאה")}
        </p>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-ink/10">
          <div
            className="h-full rounded-full bg-saffron transition-all"
            style={{ width: `${((step + 1) / total) * 100}%` }}
          />
        </div>

        <div className="mt-5 flex min-h-[20rem] flex-col justify-center sm:mt-7 sm:min-h-[18.75rem] sm:rounded-2xl sm:bg-parchment/70 sm:p-10 sm:ring-1 sm:ring-ink/8 lg:min-h-[21.25rem] lg:p-12">
          <h2
            key={current}
            data-match-question=""
            className="font-display text-[1.3125rem] leading-snug font-bold sm:text-[2rem]"
          >
            {copy[current] ?? LABELS[current]}
          </h2>

          <div className="mt-4 flex flex-wrap gap-2">
            {options.map((opt) => {
              const on =
                current === "interests"
                  ? answers.interests.includes(opt)
                  : answers[current] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    current === "interests" ? toggleInterest(opt) : setSingle(current, opt)
                  }
                  className={`rounded-control px-4 py-3 text-[0.90625rem] font-medium ring-1 transition-colors sm:px-5 sm:py-4 sm:text-[1rem] ${
                    on
                      ? "bg-saffron text-white ring-saffron"
                      : "bg-parchment text-ink/80 ring-ink/10"
                  }`}
                >
                  {on && <span className="me-1.5">✓</span>}
                  {copy["option." + opt] ?? opt}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="text-[0.84375rem] font-medium text-ink/80"
              >
                ← חזרה
              </button>
            )}
            {current === "interests" && (
              <button
                type="button"
                onClick={next}
                disabled={!answered}
                className="rounded-control bg-saffron px-5 py-3 text-[0.90625rem] font-semibold text-parchment disabled:opacity-45"
              >
                {copy["next"] ?? "להמשיך"}
              </button>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
