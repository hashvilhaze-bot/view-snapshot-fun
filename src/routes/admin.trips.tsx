import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  FilePlus2,
  Search,
  UsersRound,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Module } from "@/components/admin/operations";
import { PriceBook } from "@/components/admin/trips/catalog";
import { Workspace } from "@/components/admin/trips/workspace";
import { createTrekCatalog } from "@/lib/treks/catalog";
import { phases, tripError, type Summary, type Book, type Deal, type Catalog } from "@/lib/trips";
import { tripAdmin } from "@/lib/trip-api";
import "@/components/admin/trips/trips.css";

export const Route = createFileRoute("/admin/trips")({
  validateSearch: (q: Record<string, unknown>): { id?: number; book?: boolean } => ({
    ...(+String(q["id"]) > 0 && Number.isSafeInteger(+String(q["id"]))
      ? { id: +String(q["id"]) }
      : {}),
    ...(q["book"] ? { book: true } : {}),
  }),
  component: Trips,
});
function Trips() {
  const { id, book } = Route.useSearch();
  return <TripScreen key={id ?? (book ? "book" : "index")} />;
}
function TripScreen() {
  const { id, book } = Route.useSearch(),
    client = useQueryClient(),
    { user } = useAuth();
  const [message, notify] = useState(""),
    [problem, warn] = useState(""),
    [pending, wait] = useState(false),
    [query, filter] = useState(""),
    [group, chooseGroup] = useState("all"),
    [tab, selectTab] = useState<{ scope: string; index: number }>();

  const base = ["operations", user?.id, "trips"];
  const list = useQuery({
    queryKey: [...base, "index"],
    queryFn: () => tripAdmin<Summary[]>("index"),
    enabled: !book && !id,
    retry: false,
  });
  const prices = useQuery({
    queryKey: [...base, "book"],
    queryFn: () => tripAdmin<Book>("book"),
    enabled: !!(book || id),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const deal = useQuery({
    queryKey: [...base, id],
    queryFn: () => tripAdmin<Deal>("get", { id }),
    enabled: !!id,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const scope = String(id) + "-" + deal.data?.phase;
  const lib = Route.useRouteContext().cms.library ?? {};
  const paths = Object.entries(lib)
    .filter(([, v]) => v.kind === "trek" && v.state === "published")
    .map(([path, v]) => ({ path, name: v.title || path, published: true }));
  for (const t of createTrekCatalog()) {
    const path = "/treks/" + t.slug;
    if (!lib[path]) paths.push({ path, name: t.name, published: false });
  }
  async function execute(task: () => Promise<void>, label: string) {
    if (pending) return false;
    wait(true);
    warn("");
    notify("");
    try {
      await task();
      notify(label);
      return true;
    } catch (e) {
      warn(tripError(e));
      return false;
    } finally {
      wait(false);
    }
  }
  const save = (doc: Catalog) =>
    execute(async () => {
      const next = await tripAdmin<Book>("book_save", { doc, rev: prices.data?.rev });
      client.setQueryData([...base, "book"], next);
    }, "המחירון נשמר.");
  const run = (op: string, args: object = {}) =>
    execute(
      async () => {
        await tripAdmin(op, { id, rev: deal.data?.rev, ...args });
        const result = await deal.refetch({ throwOnError: true });
        if (result.data?.phase !== deal.data?.phase) {
          requestAnimationFrame(() =>
            document.querySelector<HTMLElement>(".tw .tw-banner")?.focus(),
          );
        }
        await client.invalidateQueries({
          predicate: (q) =>
            q.queryKey[0] === "operations" &&
            ["leads", "overview", "reports", "index"].some((s) => q.queryKey.includes(s)),
        });
      },
      (
        {
          save: "השינויים נשמרו.",
          mail: "הקישור הועבר לשירות המייל. אפשר לבדוק את מצב השליחה ליד הכתובת.",
          request: "הקישורים מוכנים. בחרו איך להעביר לכל ספק את הקישור שלו.",
          choose: "העלויות עברו להצעה למטיילים.",
          offer: "ההצעה מוכנה לשיתוף. הקישור עדיין לא נשלח.",
          revise: "העסקה חזרה לטיוטה והקישורים הקודמים בוטלו.",
          restore: "הגרסה שוחזרה כטיוטה. הקישורים הקודמים בוטלו.",
        } as Record<string, string>
      )[op] ?? "העסקה עודכנה.",
    );
  const error = (id || book ? prices.error : list.error) || (id && deal.error);
  const all = list.data ?? [];
  const groups = [
    { key: "all", label: "הכול", phases: Object.keys(phases) },
    { key: "work", label: "בהכנה", phases: ["draft", "chosen", "ready"] },
    { key: "reply", label: "מול הספקים", phases: ["request", "booking"] },
    { key: "sent", label: "נשלחו למטיילים", phases: ["offered"] },
    { key: "done", label: "הסתיימו", phases: ["won", "closed"] },
  ];
  const allowed = groups.find((x) => x.key === group)!.phases;
  const rows = all.filter(
    (t) =>
      allowed.includes(t.phase) &&
      [t.name, t.title, t.dates, phases[t.phase], "#" + t.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const steps = {
    draft: "המשך עריכה",
    request: "לבדיקת הצעות",
    chosen: "לתמחור הטיול",
    ready: "לשיתוף ההצעה",
    offered: "לבדיקת המענה",
    booking: "לאישור הספק",
    won: "לאישורי ההזמנה",
    closed: "לפרטי העסקה",
  };
  return (
    <Module title="עסקאות ומחירונים">
      <div className="tw">
        <nav aria-label="ניהול עסקאות" className="tw-nav">
          <Link
            to="/admin/trips"
            search={{}}
            activeOptions={{ exact: true }}
            className={!book && !id ? "is-active" : ""}
          >
            {id || book ? <ArrowRight size={17} /> : null} כל העסקאות
          </Link>
          <Link
            to="/admin/trips"
            search={{ book: true }}
            activeOptions={{ exact: true }}
            className={book ? "is-active" : ""}
          >
            <BookOpen size={17} /> מוצרים ומחירונים
          </Link>
          {!id && (
            <Link to="/admin/leads" search={{}} className="tw-main">
              <FilePlus2 size={17} />
              פתיחת עסקה מליד
            </Link>
          )}
        </nav>
        {error ? <p role="alert">{tripError(error)}</p> : null}
        {problem ? (
          <p
            role="alert"
            className="tw-flash"
            ref={(el) => {
              el?.scrollIntoView({ block: "nearest" });
            }}
          >
            {problem}
          </p>
        ) : (
          <p role="status" className="tw-flash">
            {pending ? "שומרים…" : message}
          </p>
        )}
        <fieldset disabled={pending}>
          {book ? (
            prices.data && <PriceBook cat={prices.data.data} save={save} />
          ) : id ? (
            prices.data &&
            deal.data && (
              <Workspace
                key={id + "-" + deal.data.rev}
                tab={tab?.scope === scope ? tab.index : deal.data.phase === "chosen" ? 2 : 0}
                selectTab={(index) => selectTab({ scope, index })}
                t={deal.data}
                cat={prices.data.data}
                paths={paths}
                save={save}
                run={run}
                refresh={() => void deal.refetch()}
              />
            )
          ) : (
            <>
              <div className="tw-banner tw-index-top">
                <div>
                  <small>ניהול הטיולים</small>
                  <h3>
                    {all.filter((t) => !["won", "closed"].includes(t.phase)).length} עסקאות פעילות
                  </h3>
                  <p>לטיול חדש, פתחו פנייה בניהול הלידים ולחצו על ״פתיחת עסקה״.</p>
                </div>
              </div>
              <div className="tw-tools">
                <div className="tw-filters" role="group" aria-label="סינון עסקאות">
                  {groups.map((g) => (
                    <button
                      key={g.key}
                      aria-pressed={group === g.key}
                      onClick={() => chooseGroup(g.key)}
                    >
                      {g.label} <span>{all.filter((t) => g.phases.includes(t.phase)).length}</span>
                    </button>
                  ))}
                </div>
                <label className="tw-search">
                  <Search size={17} />
                  <input
                    aria-label="חיפוש עסקה"
                    type="search"
                    value={query}
                    placeholder="שם, מסלול או מספר עסקה"
                    onChange={(e) => filter(e.target.value)}
                  />
                </label>
              </div>
              {!rows.length && !error && !list.isLoading && (
                <div className="tw-panel">
                  {all.length ? (
                    <div className="tw-row">
                      אין עסקאות שמתאימות לסינון.
                      <button
                        onClick={() => {
                          chooseGroup("all");
                          filter("");
                        }}
                      >
                        ניקוי הסינון
                      </button>
                    </div>
                  ) : (
                    "עדיין אין עסקאות. אפשר להתחיל גם מפנייה טלפונית דרך ״הוספת פנייה ידנית״ בניהול הלידים."
                  )}
                </div>
              )}
              <div className="tw-list">
                {rows.map((r) => (
                  <Link className="tw-list-row" key={r.id} to="/admin/trips" search={{ id: r.id }}>
                    <span>
                      <strong>{r.name || "ללא שם"}</strong>{" "}
                      <small>
                        #{r.id} · {r.title || "טרם נבחר מסלול"}
                      </small>
                    </span>
                    <span className="tw-facts">
                      <span>
                        <CalendarDays size={16} />
                        {r.dates || "טרם נקבע מועד"}
                      </span>
                      <span>
                        <UsersRound size={16} />
                        {r.pax ? (r.pax === 1 ? "מטייל אחד" : r.pax + " מטיילים") : "הרכב לא ידוע"}
                      </span>
                    </span>
                    <span className={"tw-phase is-" + r.phase}>{phases[r.phase]}</span>
                    <span className="tw-action">
                      {steps[r.phase]} <ArrowLeft size={16} />
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </fieldset>
        {(id ? prices.isLoading || deal.isLoading : book ? prices.isLoading : list.isLoading) && (
          <p role="status">טוענים נתונים…</p>
        )}
      </div>
    </Module>
  );
}
