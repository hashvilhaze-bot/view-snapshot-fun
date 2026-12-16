import { downloadReport } from "@/lib/lead-export";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Module, Period } from "@/components/admin/operations";
import { GooglePerformance } from "@/components/admin/google-performance";
import type { Metric } from "@/lib/google-reports";
import { GoogleTrends } from "@/components/admin/google-trends";
import { sitePages } from "@/lib/site-pages";
export const Route = createFileRoute("/admin/statistics")({ component: Statistics });
function Statistics() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState<Metric>();
  const [compare, setCompare] = useState(true);
  const catalog = Route.useRouteContext().cms.library ?? {};
  const pages = new Map(sitePages.filter((p) => !catalog[p.path]).map((p) => [p.path, p.name]));
  for (const [path, item] of Object.entries(catalog))
    if (item.state === "published") pages.set(path, item.title || path);
  return (
    <Module title="סטטיסטיקות האתר" tools={<Period value={days} change={setDays} />}>
      <GooglePerformance days={days} trends>
        {(t) => {
          if (!t) return null;
          const chart = (
            <GoogleTrends
              days={days}
              daily={t.daily}
              metric={metric}
              setSelected={setMetric}
              compare={compare}
              setCompare={setCompare}
            />
          );
          if (!t.ga && !t.search) return chart;
          const rows = [...new Set([...pages.keys(), ...Object.keys(t.pages)])]
            .map((path) => ({ path, name: pages.get(path) || path }))
            .sort((a, b) => (t.pages[b.path]?.views ?? 0) - (t.pages[a.path]?.views ?? 0));
          return (
            <>
              {chart}
              <div className="ops-head">
                <h3>ביצועים לפי עמוד</h3>
                <button
                  className="p-link"
                  onClick={() =>
                    downloadReport("statistics-" + days + "d", [
                      [
                        "עמוד",
                        "כתובת",
                        "צפיות באתר",
                        "קליקים מחיפוש",
                        "חשיפות בחיפוש",
                        "תקופה בימים",
                      ],
                      ...rows.map((p) => [
                        p.name,
                        p.path,
                        t.ga ? (t.pages[p.path]?.views ?? 0) : null,
                        t.search ? (t.pages[p.path]?.clicks ?? 0) : null,
                        t.search ? (t.pages[p.path]?.impressions ?? 0) : null,
                        days,
                      ]),
                    ])
                  }
                >
                  ייצוא סטטיסטיקות ל־CSV
                </button>
              </div>
              <div className="ops-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>עמוד</th>
                      <th>צפיות באתר</th>
                      <th>קליקים מחיפוש</th>
                      <th>חשיפות בחיפוש</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.path}>
                        <th>{p.name}</th>
                        <td>{t.ga ? (t.pages[p.path]?.views ?? 0) : "—"}</td>
                        <td>{t.search ? (t.pages[p.path]?.clicks ?? 0) : "—"}</td>
                        <td>{t.search ? (t.pages[p.path]?.impressions ?? 0) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          );
        }}
      </GooglePerformance>
    </Module>
  );
}
