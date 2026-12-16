import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { historySchema, staffSchema, statuses, type Status } from "@/lib/cms";
import { pageName } from "@/lib/site-pages";
import { useSection } from "@/hooks/use-operations";
import { FetchState, Module, Pager } from "@/components/admin/operations";
const actions: Record<string, string> = {
  site_brand: "עדכון הגדרות האתר",
  site_menus: "עריכת תפריטים",
  site_redirects: "עדכון הפניות 301",
  lead_trash: "העברת פנייה לסל המיחזור",
  lead_recover: "שחזור פנייה",
  lead_export: "ייצוא פניות",
  manual_lead: "הוספת פנייה ידנית",
  media_trash: "העברת קובץ לסל המיחזור",
  media_restore: "שחזור קובץ מהסל",
  visual_publish: "פרסום עיצוב",
  visual_draft: "שמירת טיוטת עיצוב",
  visual_restore: "שחזור עיצוב",
  media_metadata: "עדכון פרטי מדיה",
  library_type: "שינוי סוג תוכן",
  library_draft: "שמירת טיוטה",
  library_publish: "פרסום תוכן",
  library_trash: "העברה לסל המיחזור",
  library_recover: "החזרה מסל המיחזור",
  library_restore: "שחזור גרסה",
  library_unpublish: "הסרה מפרסום",
  team_invite: "יצירת הזמנה",
  team_accept: "הצטרפות לצוות",
  team_renew: "חידוש הזמנה",
  team_update: "שינוי הרשאות",
  team_disable: "השבתת גישה",
  publish: "פרסום תוכן",
  draft: "שמירת טיוטה",
  calendar: "עריכת תאריך פרסום",
  lead: "עדכון פנייה",
  seo: "עדכון SEO",
  settings: "עדכון חיבורים",
  form_actions: "עדכון פעולות טופס",
  retry: "שליחה חוזרת ל־Make",
};
export const Route = createFileRoute("/admin/history")({ component: History });
function History() {
  const team = useSection("actors", staffSchema);
  const [page, setPage] = useState(0),
    [actor, setActor] = useState(""),
    q = useSection("history", historySchema, { offset: page * 50, actor });
  return (
    <Module title="יומן שינויים">
      <label>
        חשבון מנהל
        <select
          value={actor}
          onChange={(e) => {
            setActor(e.target.value);
            setPage(0);
          }}
        >
          <option value="">כל המנהלים</option>
          {(team.data ?? []).map((e) => (
            <option key={e}>{e}</option>
          ))}
        </select>
      </label>
      <FetchState query={q} />
      {q.data && (
        <>
          {q.data.length ? (
            <div className="ops-scroll">
              <table>
                <thead>
                  <tr>
                    <th>מועד</th>
                    <th>מנהל</th>
                    <th>פעולה</th>
                    <th>פריט</th>
                    <th>פרטי השינוי</th>
                  </tr>
                </thead>
                <tbody>
                  {q.data.slice(0, 50).map((r, i) => (
                    <tr key={i}>
                      <td>
                        {new Date(r.created_at).toLocaleString("he-IL", {
                          timeZone: "Asia/Jerusalem",
                        })}
                      </td>
                      <td>
                        <bdi>{r.actor}</bdi>
                      </td>
                      <td>{actions[r.action] ?? r.action}</td>
                      <td>
                        {r.item ? (
                          <a
                            href={
                              "/admin/content?id=" +
                              r.item +
                              "&panel=history" +
                              (r.revision ? "#revision-" + r.revision : "")
                            }
                          >
                            {r.detail || pageName(r.target)}
                            {r.revision ? " · גרסה " + r.revision : ""}
                          </a>
                        ) : r.action === "lead_export" ? (
                          "פניות"
                        ) : r.action === "lead" ||
                          r.action === "retry" ||
                          r.action === "lead_trash" ||
                          r.action === "lead_recover" ? (
                          "פנייה " + r.target.slice(0, 8)
                        ) : r.action === "settings" ? (
                          "הגדרות האתר"
                        ) : (
                          pageName(r.target)
                        )}
                      </td>
                      <td>
                        {r.previous_title
                          ? "הכותרת שונתה מ״" + r.previous_title + "״ ל״" + r.detail + "״"
                          : r.detail.replace(/status:(\w+)/g, (_, s: Status) => statuses[s] ?? s) ||
                            "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="ops-empty">כאן יופיעו השינויים שהמנהלים ישמרו במערכת.</p>
          )}
          <Pager page={page} more={q.data.length > 50} change={setPage} />
        </>
      )}
    </Module>
  );
}
