import { createFileRoute } from "@tanstack/react-router";
import { CornerDownLeft, Trash2 } from "lucide-react";
import { SiteControlPanel, PageOptions } from "@/components/admin/site-control-panel";
import { redirectError } from "@/lib/site-pages";
import { normalizePath, redirectsSchema, type RedirectRule } from "@/lib/site-controls";
export const Route = createFileRoute("/admin/redirects")({ component: Redirects });
function Redirects() {
  const { cms } = Route.useRouteContext(),
    library = cms.library ?? {},
    automatic = Object.entries(library).filter(([, e]) => e.state === "redirect" && e.to);
  return (
    <SiteControlPanel
      section="site_redirects"
      title="הפניות 301"
      intro="הפניה קבועה מעבירה מטיילים ומנועי חיפוש מהכתובת הישנה לעמוד העדכני. פרמטרים של קמפיין נשמרים במעבר."
      schema={redirectsSchema}
      validate={(v) => redirectError(cms, v.items ?? [])}
      button="שמירת הפניות"
    >
      {(v, change) => {
        const items = v.items ?? [];
        const update = (i: number, key: keyof RedirectRule, s: string) =>
          change({ items: items.map((r, j) => (i === j ? { ...r, [key]: s } : r)) });
        return (
          <>
            <section className="control-card">
              <h3>הפניות ידניות</h3>
              {items.length === 0 && <p>עדיין אין הפניות ידניות.</p>}
              {items.map((r, i) => (
                <div key={i} className="control-rule">
                  <label>
                    כתובת ישנה
                    <input
                      dir="ltr"
                      placeholder="/old-trek"
                      maxLength={300}
                      required
                      value={r.from}
                      onChange={(e) => update(i, "from", e.target.value)}
                      onBlur={() => update(i, "from", normalizePath(r.from) || r.from)}
                    />
                  </label>
                  <CornerDownLeft aria-hidden="true" />
                  <label>
                    עמוד היעד
                    <input
                      dir="ltr"
                      list="site-page-choices"
                      placeholder="/treks"
                      maxLength={300}
                      required
                      value={r.to}
                      onChange={(e) => update(i, "to", e.target.value)}
                      onBlur={() => update(i, "to", normalizePath(r.to) || r.to)}
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={"הסרת הפניה " + r.from}
                    onClick={() => change({ items: items.filter((_, j) => j !== i) })}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              <div className="control-add">
                <button
                  type="button"
                  disabled={items.length >= 250}
                  onClick={() => change({ items: [...items, { from: "", to: "" }] })}
                >
                  הוספת הפניה
                </button>
              </div>
            </section>
            <section className="control-card">
              <h3>הפניות משינוי כתובת בספריית התוכן</h3>
              {automatic.length ? (
                <ul className="control-aliases">
                  {automatic.map(([from, e]) => (
                    <li key={from}>
                      <bdi>{from}</bdi> ← <bdi>{e.to}</bdi>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>כשתתפרסם כתובת חדשה לעמוד קיים, הכתובת הקודמת תופיע כאן.</p>
              )}
            </section>
            <PageOptions cms={cms} />
          </>
        );
      }}
    </SiteControlPanel>
  );
}
