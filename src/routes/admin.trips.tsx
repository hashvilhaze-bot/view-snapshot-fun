import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { useState } from "react";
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
  const { id, book } = Route.useSearch(),
    client = useQueryClient(),
    { user } = useAuth();
  const [message, notify] = useState(""),
    [problem, warn] = useState(""),
    [pending, wait] = useState(false),
    [query, filter] = useState("");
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
        await deal.refetch({ throwOnError: true });
        await client.invalidateQueries({
          predicate: (q) =>
            q.queryKey[0] === "operations" &&
            ["leads", "overview", "reports", "index"].some((s) => q.queryKey.includes(s)),
        });
      },
      op === "mail" ? "הבקשה לשליחה הועברה לשירות המייל." : "העסקה עודכנה.",
    );
  const error = (id || book ? prices.error : list.error) || (id && deal.error);
  const rows = list.data?.filter((t) =>
    [t.name, t.title, t.dates, phases[t.phase], String(t.id)].join(" ").includes(query.trim()),
  );
  return (
    <Module title="עסקאות ומחירונים">
      <div className="tw">
        <nav aria-label="ניהול עסקאות" className="tw-flex">
          <Link to="/admin/trips" search={{}} className={!book && !id ? "tw-main" : ""}>
            כל העסקאות
          </Link>
          {id && (
            <Link to="/admin/trips" search={{ id }} className="tw-main">
              עסקה #{id}
            </Link>
          )}
          <Link to="/admin/trips" search={{ book: true }} className={book ? "tw-main" : ""}>
            מוצרים ומחירונים
          </Link>
          <Link to="/admin/leads" search={{}}>
            פתיחת עסקה מליד
          </Link>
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
              <div className="tw-banner">
                <div>
                  <small>מהפנייה ועד לאישור ההזמנה</small>
                  <h3>הטיולים שבדרך</h3>
                </div>
                <strong>{list.data?.length ?? 0} עסקאות</strong>
              </div>
              <label>
                חיפוש עסקה
                <input
                  type="search"
                  value={query}
                  placeholder="מספר עסקה, שם, מסלול או שלב"
                  onChange={(e) => filter(e.target.value)}
                />
              </label>
              {rows?.length === 0 && (
                <div className="tw-panel">
                  {query
                    ? "לא נמצאו עסקאות בחיפוש הזה."
                    : "להתחלה פתחו פנייה בניהול לידים ולחצו על ״פתיחת עסקה״."}
                </div>
              )}
              {rows?.map((r) => (
                <Link className="tw-row tw-card" key={r.id} to="/admin/trips" search={{ id: r.id }}>
                  <span>
                    <strong>
                      #{r.id} · {r.name}
                    </strong>
                    <small>
                      {r.title} · {r.dates}
                    </small>
                  </span>
                  <span>{phases[r.phase]} ←</span>
                </Link>
              ))}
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
