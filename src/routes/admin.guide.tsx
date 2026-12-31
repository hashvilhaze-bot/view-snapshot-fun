import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { adminSections } from "@/components/admin/sections";
import { contentTasks, instructions, tripTasks } from "@/lib/admin-guide";
import { canOpen, usePermissions } from "@/lib/team";
import { Module } from "@/components/admin/operations";

export const Route = createFileRoute("/admin/guide")({ component: Guide });

const groups = {
  תוכן: "עריכת תוכן ופרסום",
  ניהול: "פניות, דוחות וניהול הצוות",
  "תוכן האתר": "תפריטים והגדרות האתר",
  מערכת: "לוח הניהול",
} satisfies Record<(typeof adminSections)[number]["section"], string>;

function Steps({ items }: { items: string[] }) {
  return (
    <ol>
      {items.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}

function Guide() {
  const access = usePermissions();
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = words.length > 0;
  const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  const topics = adminSections.flatMap((section) => {
    if (section.to === "/admin/guide" || !canOpen(section.to, access)) return [];
    const steps = instructions[section.to];
    const tasks =
      section.to === "/admin/content"
        ? contentTasks
        : section.to === "/admin/trips"
          ? tripTasks
          : [];
    const topicMatch = matches(section.name + " " + steps.join(" "));
    const matchingTasks = tasks.filter((task) => matches(task.title + " " + task.steps.join(" ")));
    if (!topicMatch && !matchingTasks.length) return [];
    return [
      {
        section,
        steps: topicMatch ? steps : [],
        tasks: topicMatch ? tasks : matchingTasks,
        matchingTasks,
      },
    ];
  });
  // Start a first-time editor in the library where they can open or create a page.
  topics.sort(
    (a, b) => Number(b.section.to === "/admin/content") - Number(a.section.to === "/admin/content"),
  );

  return (
    <Module title="מדריך למשתמש">
      <p>מה תרצו לעשות באתר? פתחו נושא כדי לראות את השלבים ואת הקישור למסך שבו מבצעים אותם.</p>
      <label>
        חיפוש במדריך
        <input
          type="search"
          placeholder="למשל, הוספת מאמר או שמירת טיוטה"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p role="status" className={searching ? "guide-search-status" : "sr-only"}>
        {searching &&
          (topics.length
            ? `נושאים שנמצאו: ${topics.length}`
            : "לא נמצאו נושאים מתאימים. נסו לחפש מילה אחרת.")}
      </p>
      {Object.entries(groups).map(([group, title]) => {
        const members = topics.filter(({ section }) => section.section === group);
        if (!members.length) return null;
        return (
          <section key={group} className="guide-group">
            <h3>{title}</h3>
            <div className="guide-topics">
              {members.map(({ section, steps, tasks, matchingTasks }) => (
                <details
                  className="ops-panel guide-topic"
                  key={section.to + searching}
                  open={searching || undefined}
                >
                  <summary>{section.name}</summary>
                  {steps.length > 0 && <Steps items={steps} />}
                  {tasks.map((task) => (
                    <details
                      className="guide-task"
                      key={task.title}
                      open={(searching && matchingTasks.includes(task)) || undefined}
                    >
                      <summary>{task.title}</summary>
                      <Steps items={task.steps} />
                    </details>
                  ))}
                  <Link className="p-link" to={section.to}>
                    פתיחת {section.name}
                  </Link>
                </details>
              ))}
            </div>
          </section>
        );
      })}
    </Module>
  );
}
