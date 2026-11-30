import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { adminSections } from "@/components/admin/sections";
import { instructions, contentTasks } from "@/lib/admin-guide";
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
      (
        s.name +
        " " +
        instructions[s.to].join(" ") +
        (s.to === "/admin/content"
          ? " " + contentTasks.map((t) => t.title + " " + t.steps.join(" ")).join(" ")
          : "")
      )
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <Module title="מדריך למשתמש">
      <p>מה תרצו לעשות באתר? בחרו נושא או חפשו פעולה, למשל ״סרטון״ או ״שמירת טיוטה״.</p>
      <label>
        חיפוש במדריך
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="guide-topics">
        {topics.map((s) => (
          <details className="ops-panel" key={s.to}>
            <summary>{s.name}</summary>
            <ol>
              {instructions[s.to].map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {s.to === "/admin/content" &&
              contentTasks.map((t) => (
                <section key={t.title} className="guide-task">
                  <h3>{t.title}</h3>
                  <ol>
                    {t.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </section>
              ))}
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
