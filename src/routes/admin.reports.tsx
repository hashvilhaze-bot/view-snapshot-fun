import { createFileRoute, Link } from "@tanstack/react-router";
import { downloadReport } from "@/lib/lead-export";
import { submittedFormScope } from "@/lib/form-actions";
import { reportsSchema } from "@/lib/cms";
import { reportGroupLabel, reportGroups, reportPeriod } from "@/lib/report-filters";
import { useSection } from "@/hooks/use-operations";
import { FetchState, Module, Period } from "@/components/admin/operations";
export const Route = createFileRoute("/admin/reports")({
  validateSearch: reportPeriod,
  component: Reports,
});
function Reports() {
  const library = Route.useRouteContext().cms.library;
  const navigate = Route.useNavigate();
  const { days = 30, by: group = "channel" } = Route.useSearch();
  const q = useSection("reports", reportsSchema, { days }),
    groups = new Map<string, { leads: number; won: number }>();
  let total = 0,
    won = 0;
  for (const row of q.data ?? []) {
    const key = group === "form" ? submittedFormScope(row.form, row.form_page) : row[group],
      x = groups.get(key) ?? { leads: 0, won: 0 };
    x.leads += row.leads;
    x.won += row.won;
    groups.set(key, x);
    total += row.leads;
    won += row.won;
  }
  return (
    <Module
      title="דוח המרות"
      tools={
        <Period
          value={days}
          change={(n) =>
            void navigate({
              search: (previous) => ({ ...previous, days: n }),
              replace: true,
              resetScroll: false,
            })
          }
        />
      }
    >
      <p>שיעור הסגירה הוא חלקן של הפניות בסטטוס ״נסגר״ מתוך הפניות שהתקבלו בתקופה שנבחרה.</p>
      <FetchState query={q} />
      {q.data && (
        <>
          <div className="ops-metrics">
            {[
              ["פניות", total],
              ["נסגרו", won],
              ["שיעור סגירה", total ? Math.round((100 * won) / total) + "%" : "אין מספיק נתונים"],
            ].map(([l, v]) => (
              <div key={l}>
                <span>{l}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <label>
            פילוח
            <select
              aria-label="פילוח"
              value={group}
              onChange={(e) => {
                const by = e.target.value as typeof group;
                void navigate({
                  search: (previous) => ({ ...previous, by }),
                  replace: true,
                  resetScroll: false,
                });
              }}
            >
              {Object.entries(reportGroups).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {groups.size > 0 && (
            <button
              className="p-link"
              onClick={() =>
                downloadReport("conversions-" + days + "d-" + group, [
                  [reportGroups[group], "פניות", "נסגרו", "שיעור סגירה", "תקופה בימים"],
                  ...[...groups]
                    .sort((a, b) => b[1].leads - a[1].leads)
                    .map(([k, x]) => [
                      reportGroupLabel(group, k, library),
                      x.leads,
                      x.won,
                      Math.round((100 * x.won) / x.leads) + "%",
                      days,
                    ]),
                  ["סך הכול", total, won, Math.round((100 * won) / total) + "%", days],
                ])
              }
            >
              ייצוא דוח המרות ל־CSV
            </button>
          )}
          {groups.size ? (
            <div className="ops-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{reportGroups[group]}</th>
                    <th>פניות</th>
                    <th>נסגרו</th>
                    <th>שיעור סגירה</th>
                  </tr>
                </thead>
                <tbody>
                  {[...groups]
                    .sort((a, b) => b[1].leads - a[1].leads)
                    .map(([k, x]) => {
                      const title = reportGroupLabel(group, k, library);
                      const search = { days, by: group, value: k };
                      return (
                        <tr key={k}>
                          <th scope="row">{title}</th>
                          <td>
                            <Link
                              className="p-link"
                              to="/admin/leads"
                              search={search}
                              aria-label={`פתיחת ${x.leads} פניות, ${title}`}
                            >
                              {x.leads}
                            </Link>
                          </td>
                          <td>
                            {x.won ? (
                              <Link
                                className="p-link"
                                to="/admin/leads"
                                search={{ ...search, won: true }}
                                aria-label={`פתיחת ${x.won} פניות שנסגרו, ${title}`}
                              >
                                {x.won}
                              </Link>
                            ) : (
                              0
                            )}
                          </td>
                          <td>{Math.round((100 * x.won) / x.leads)}%</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="ops-empty">טרם התקבלו פניות בתקופה הזאת.</p>
          )}
        </>
      )}
    </Module>
  );
}
