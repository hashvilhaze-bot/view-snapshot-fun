import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { calendarSchema, editCms } from "@/lib/cms";
import { GooglePerformance } from "@/components/admin/google-performance";
import { useSave, useSection } from "@/hooks/use-operations";
import { FetchState, Module, Period } from "@/components/admin/operations";
export const Route = createFileRoute("/admin/calendar")({ component: Calendar });
function Calendar() {
  const [days, setDays] = useState(30),
    q = useSection("calendar", calendarSchema, { days });
  return (
    <Module title="יומן תוכן" tools={<Period value={days} change={setDays} />}>
      <p>
        לכל מאמר מוצגים תאריך הפרסום, פניות שהגיעו ממנו וביצועים בתקופה הנבחרת. אפשר להשלים תאריך
        חסר מתוך תיעוד הפרסום שלכם.
      </p>
      <FetchState query={q} />
      <GooglePerformance days={days}>
        {(t) =>
          q.data && (
            <div className="ops-scroll">
              <table>
                <thead>
                  <tr>
                    <th>מאמר</th>
                    <th>תאריך פרסום</th>
                    <th>פניות</th>
                    <th>צפיות</th>
                    <th>קליקים מחיפוש</th>
                    <th>חשיפות בחיפוש</th>
                  </tr>
                </thead>
                <tbody>
                  {q.data.articles.map((a) => {
                    const p = a.path;
                    const sum = (metric: "views" | "clicks" | "impressions") =>
                      a.paths.reduce((n, key) => n + (t?.pages[key]?.[metric] ?? 0), 0);
                    return (
                      <tr key={p}>
                        <th>
                          <a href={p}>{a.title}</a>
                          <br />
                          <Link to="/admin/content" search={{ kind: "article", id: a.id }}>
                            עריכת המאמר
                          </Link>
                        </th>
                        <td>
                          <PublicationDate
                            key={p + (a.published_on ?? "")}
                            path={a.date_key}
                            saved={a.published_on ?? ""}
                            previous={a.manual_date ?? ""}
                            reload={() => q.refetch()}
                          />
                        </td>
                        <td>{a.leads}</td>
                        <td>{t?.ga ? sum("views") : "—"}</td>
                        <td>{t?.search ? sum("clicks") : "—"}</td>
                        <td>{t?.search ? sum("impressions") : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        }
      </GooglePerformance>
    </Module>
  );
}
function PublicationDate({
  path,
  saved,
  previous,
  reload,
}: {
  path: string;
  saved: string;
  previous: string;
  reload: () => Promise<unknown>;
}) {
  const [date, setDate] = useState(saved),
    save = useSave();
  return (
    <div>
      <input
        aria-label={"תאריך פרסום " + path}
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      {date && date !== saved && (
        <button
          disabled={save.saving}
          onClick={() =>
            save.run(async () => {
              await editCms("calendar", path, 0, { date, previous });
              await reload();
            })
          }
        >
          שמירת התאריך
        </button>
      )}
      <small role="status">{save.message}</small>
    </div>
  );
}
