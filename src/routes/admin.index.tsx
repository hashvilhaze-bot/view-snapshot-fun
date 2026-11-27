import { createFileRoute, Link } from "@tanstack/react-router";
import { canOpen, contentTypes, usePermissions } from "@/lib/team";
import { adminSections } from "@/components/admin/sections";
import { overviewSchema } from "@/lib/cms";
import { useSection } from "@/hooks/use-operations";
import { FetchState, Module } from "@/components/admin/operations";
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
              {totals.leads ? Math.round((100 * totals.won) / totals.leads) + "%" : "—"}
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
  return (
    <Module title="סקירת האתר">
      {access.crm && <LeadMetrics />}
      {access.role === "content_editor" && (
        <p>סוגי התוכן שהוקצו לך: {access.types.map((t) => contentTypes[t]).join(" ו")}.</p>
      )}
      {["תוכן", "תוכן האתר", "ניהול"]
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
    </Module>
  );
}
