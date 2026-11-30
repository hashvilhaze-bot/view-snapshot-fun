import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { adminSections } from "@/components/admin/sections";
import { instructions, guideUpdates } from "@/lib/admin-guide";
import { canOpen, usePermissions } from "@/lib/team";
import { Module } from "@/components/admin/operations";
export const Route = createFileRoute("/admin/guide")({ component: Guide });
function Guide() {
  const access = usePermissions(),
    [query, setQuery] = useState("");
  const topics = adminSections.filter(
    (s) =>
      s.to !== "/admin/guide" &&
      canOpen(s.to, access) &&
      (s.name + " " + instructions[s.to].join(" ")).includes(query.trim()),
  );
  return (
    <Module title="מדריך למשתמש">
      <p>מה תרצו לעשות באתר? בחרו נושא או חפשו פעולה, למשל ״סרטון״ או ״שמירת טיוטה״.</p>
      <label>
        חיפוש במדריך
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {!query && (
        <details className="ops-panel">
          <summary>מה חדש במערכת</summary>
          <ul>
            {guideUpdates
              .filter((u) => canOpen(u.section, access))
              .map((u) => (
                <li key={u.date + u.section}>
                  <time dateTime={u.date}>{u.date.split("-").reverse().join(".")}</time> · {u.text}
                </li>
              ))}
          </ul>
        </details>
      )}
      <div className="guide-topics">
        {topics.map((s) => (
          <details className="ops-panel" key={s.to}>
            <summary>{s.name}</summary>
            <ol>
              {instructions[s.to].map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Link className="p-link" to={s.to}>
              פתיחת {s.name}
            </Link>
          </details>
        ))}
        {!topics.length && <p role="status">לא נמצאו נושאים מתאימים. אפשר לנסות מילה אחרת.</p>}
      </div>
    </Module>
  );
}
