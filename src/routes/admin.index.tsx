import { createFileRoute, Link } from "@tanstack/react-router";
import { canOpen, contentTypes, usePermissions } from "@/lib/team";
import { adminSections } from "@/components/admin/sections";
import { overviewSchema } from "@/lib/cms";
import { useSection } from "@/hooks/use-operations";
import { FetchState } from "@/components/admin/operations";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { libraryRows, singular } from "@/lib/library";
import { ChevronLeft } from "lucide-react";
import ridge from "@/assets/gallery/khopra-danda.jpg";
export const Route = createFileRoute("/admin/")({ component: Overview });
function LeadMetrics() {
  const q = useSection("overview", overviewSchema);
  const totals = q.data;
  return (
    <>
      <FetchState query={q} />
      {totals && (
        <div className="ops-metrics">
          <div>
            <Link to="/admin/leads" search={{ due: "today" }}>
              פניות למעקב עד היום
            </Link>
            <strong>{totals.due}</strong>
          </div>
          <div>
            <span>פניות ב־30 הימים האחרונים</span>
            <strong>{totals.leads}</strong>
          </div>
          <div>
            <span>מתוכן נסגרו</span>
            <strong>{totals.won}</strong>
          </div>
          <div>
            <span>שיעור סגירה</span>
            <strong>
              {totals.leads
                ? Math.round((100 * totals.won) / totals.leads) + "%"
                : "אין מספיק נתונים"}
            </strong>
          </div>
        </div>
      )}
    </>
  );
}
function Overview() {
  const access = usePermissions();
  const sections = adminSections.filter((s) => canOpen(s.to, access));
  const { user } = useAuth();
  const content = useQuery({
    queryKey: ["library", user?.id],
    queryFn: libraryRows,
    enabled: canOpen("/admin/content", access),
    retry: false,
  });
  const drafts = content.data?.filter((r) => !r.trashed && r.live !== r.revision) ?? [];
  const recent =
    content.data?.filter(
      (r) => !r.trashed && r.live !== null && (r.live > 1 || r.source === null),
    ) ?? [];
  return (
    <section className="cms-module ops library">
      <header className="library-banner">
        <div>
          <h2>סקירת האתר</h2>
          {canOpen("/admin/content", access) && (
            <Link className="overview-library-link" to="/admin/content">
              לספריית התוכן <ChevronLeft size={16} />
            </Link>
          )}
        </div>
        <img src={ridge} alt="" width={720} height={360} />
      </header>
      {access.crm && <LeadMetrics />}
      {content.data && (
        <section className="ops-split">
          {[
            { rows: drafts, title: "טיוטות בעריכה", empty: "אין כרגע טיוטות שממתינות לפרסום." },
            { rows: recent, title: "פרסומים אחרונים", empty: "פרסומים חדשים מהמערכת יופיעו כאן." },
          ].map(({ rows, title, empty }) => {
            return (
              <div className="ops-panel" key={title}>
                <h3>{title}</h3>
                {rows.length ? (
                  rows.slice(0, 3).map((r) => (
                    <Link key={r.id} to="/admin/content" search={{ id: r.id }}>
                      {singular[r.kind]} · {r.title}
                    </Link>
                  ))
                ) : (
                  <p>{empty}</p>
                )}
              </div>
            );
          })}
        </section>
      )}
      {access.role === "content_editor" && (
        <p>סוגי התוכן שהוקצו לך: {access.types.map((t) => contentTypes[t]).join(" ו")}.</p>
      )}
      {["מערכת", "תוכן", "תוכן האתר", "ניהול"]
        .filter((group) => sections.some((s) => s.section === group))
        .map((group) => (
          <section className="ops-group" key={group}>
            <h3>{group}</h3>
            <div className="cms-grid">
              {sections.map((s) =>
                "description" in s && s.section === group ? (
                  <Link key={s.to} to={s.to}>
                    <h4>{s.name}</h4>
                    <p>{s.description}</p>
                  </Link>
                ) : null,
              )}
            </div>
          </section>
        ))}
    </section>
  );
}
