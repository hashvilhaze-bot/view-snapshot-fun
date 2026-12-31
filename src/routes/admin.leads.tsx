import { tripAdmin } from "@/lib/trip-api";
import { phases, tripError, type Summary } from "@/lib/trips";
import { useAuth } from "@/hooks/use-auth";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ManualLead } from "@/components/admin/manual-lead";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  dateLabel,
  editCms,
  formNames,
  leadsSchema,
  readCms,
  exportSchema,
  friendlyError,
  statuses,
  type Lead,
  type Status,
} from "@/lib/cms";
import { submittedFormName } from "@/lib/form-actions";
import { pageName } from "@/lib/site-pages";
import { leadSearch, reportGroupLabel, reportGroups } from "@/lib/report-filters";
import { usePermissions } from "@/lib/team";
import { downloadLeads } from "@/lib/lead-export";
import { useSave, useSection } from "@/hooks/use-operations";
import { FetchState, Module, Pager } from "@/components/admin/operations";
export const Route = createFileRoute("/admin/leads")({
  validateSearch: leadSearch,
  component: LeadListRoute,
});
function LeadListRoute() {
  const search = Route.useSearch();
  return <Leads key={JSON.stringify(search)} />;
}
const mailStatus: Record<string, string> = {
  mail_pending: "התראה במייל ממתינה לשליחה",
  mail_queued: "ההתראה במייל בתהליך שליחה",
  mail_accepted: "שירות המייל קיבל את ההתראה לשליחה",
  mail_failed: "שליחת ההתראה במייל נכשלה. הפנייה נשמרה במערכת.",
  site_only: "הפנייה נשמרה כשההתראות במייל היו כבויות",
  sent: "הפנייה הועברה למערכת הקודמת",
  failed: "ההעברה למערכת הקודמת נכשלה. הפנייה נשמרה כאן.",
};
const fieldNames: Record<string, string> = {
  email: "מייל",
  note: "הודעת המטייל",
  dates: "תקופה",
  travelers: "נוסעים",
  interests: "תחומי עניין",
  selected: "בחירות",
  considered: "מסלולים שנשקלו",
  quizAnswers: "תשובות לשאלון",
  fitScores: "התאמות",
  contextSource: "מקור הבקשה",
};
function Leads() {
  const client = useQueryClient();
  const admin = usePermissions().role === "admin";
  const { user } = useAuth();
  const trips = useQuery({
    queryKey: ["operations", user?.id, "trips", "index"],
    queryFn: () => tripAdmin<Summary[]>("index"),
    enabled: admin,
    retry: false,
  });
  const library = Route.useRouteContext().cms.library;
  const { days, by, value, won, due: initialDue } = Route.useSearch();
  const report = days && by && value !== undefined ? { days, by, value } : undefined;
  const [filter, setFilter] = useState(won ? "won" : ""),
    [assignee, setAssignee] = useState(""),
    [form, setForm] = useState(""),
    [origin, setOrigin] = useState(""),
    [channel, setChannel] = useState(""),
    [trash, setTrash] = useState(false),
    [exporting, setExporting] = useState(false),
    [message, setMessage] = useState(""),
    [due, setDue] = useState(initialDue === "today"),
    [page, setPage] = useState(0);
  const [search, searchFor] = useState("");
  const [term, setTerm] = useState("");
  const searching = search.trim() !== term;
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const filters = {
    search: term,
    status: filter,
    assignee,
    form,
    origin_page: origin,
    channel,
    trash,
    due,
    ...(report && { days: report.days, report_by: report.by, report_value: report.value }),
  };
  const query = useSection("leads", leadsSchema, { ...filters, offset: page * 30 });
  // Older preview databases may ignore the search argument until migrated.
  function matches(row: Pick<Lead, "payload">) {
    const { name, email, phone } = row.payload;
    if (!term || [name, email].some((v) => v?.toLowerCase().includes(term.toLowerCase())))
      return true;
    const digits = term.replace(/\D/g, "");
    return !!digits && /^[+\d(). -]+$/.test(term) && !!phone?.replace(/\D/g, "").includes(digits);
  }
  const shown = query.data?.rows.slice(0, 30).filter(matches) ?? [];
  const outdated = query.data?.rows.some((l) => !matches(l));
  const activeFilters = [assignee, form, origin, channel].filter(Boolean).length;
  function selectFilter(
    label: string,
    current: string,
    options: [string, string][],
    change: (v: string) => void,
  ) {
    return (
      <label>
        {label}
        <select
          value={current}
          onChange={(e) => {
            change(e.target.value);
            setPage(0);
          }}
        >
          <option value="">הכול</option>
          {options.map(([v, title]) => (
            <option key={v} value={v}>
              {title}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <Module title="ניהול לידים">
      {query.data && !report && !trash && (
        <ManualLead
          staff={query.data.staff}
          reload={() => {
            setPage(0);
            setFilter("");
            setAssignee("");
            setChannel("");
            setForm("");
            setOrigin("");
            setDue(false);
            void client.invalidateQueries({
              predicate: (q) =>
                q.queryKey.some((k) => ["leads", "reports", "overview"].includes(String(k))),
            });
          }}
        />
      )}
      {report && (
        <div className="ops-panel report-leads-context">
          <p>
            <strong>
              {reportGroups[report.by]} · {reportGroupLabel(report.by, report.value, library)}
            </strong>{" "}
            · {report.days} הימים האחרונים
          </p>
          <div>
            <Link
              className="p-link"
              to="/admin/reports"
              search={{ days: report.days, by: report.by }}
            >
              חזרה לדוח ההמרות
            </Link>
            <Link className="p-link" to="/admin/leads" search={{}}>
              הצגת כל הפניות
            </Link>
          </div>
        </div>
      )}
      <div className="ops-panel lead-find">
        <div className="ops-controls">
          <label>
            חיפוש פנייה
            <input
              type="search"
              value={search}
              placeholder="שם, טלפון או מייל"
              maxLength={160}
              onChange={(e) => {
                searchFor(e.target.value);
                setPage(0);
              }}
            />
          </label>
          {admin && !report && (
            <label>
              תיקייה
              <select
                value={trash ? "trash" : "open"}
                onChange={(e) => {
                  setTrash(e.target.value === "trash");
                  setPage(0);
                  setOrigin("");
                  setChannel("");
                  setDue(false);
                }}
              >
                <option value="open">פניות פעילות</option>
                <option value="trash">סל המיחזור</option>
              </select>
            </label>
          )}
          <label>
            סטטוס
            <select
              aria-label="סטטוס"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">כל הסטטוסים</option>
              {Object.entries(statuses).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="ops-check">
            <input
              type="checkbox"
              checked={due}
              onChange={(e) => {
                setDue(e.target.checked);
                setPage(0);
              }}
            />
            למעקב עד היום
          </label>
        </div>
        <details className="lead-more">
          <summary>
            סינון לפי מטפל, טופס ומקור פנייה {activeFilters > 0 && "(" + activeFilters + ")"}
          </summary>
          <div className="ops-controls">
            {selectFilter(
              "מטפל",
              assignee,
              [
                ["unassigned", "טרם שויך"],
                ...(query.data?.staff ?? []).map((v): [string, string] => [v, v]),
              ],
              setAssignee,
            )}
            {report?.by !== "form" &&
              selectFilter("סוג הטופס", form, Object.entries(formNames), setForm)}
            {report?.by !== "channel" &&
              selectFilter(
                "ערוץ הגעה",
                channel,
                (query.data?.channels ?? []).map((v) => [v, v === "direct" ? "ישיר" : v]),
                setChannel,
              )}
            {report?.by !== "origin_page" &&
              selectFilter(
                "עמוד מפנה",
                origin,
                (query.data?.origins ?? []).map((v) => [v, pageName(v, library)]),
                setOrigin,
              )}
          </div>
        </details>
        <div className="ops-controls">
          {(activeFilters > 0 || due || filter || search) && (
            <button
              onClick={() => {
                setPage(0);
                searchFor("");
                setAssignee("");
                setForm("");
                setOrigin("");
                setChannel("");
                setDue(false);
                setFilter("");
              }}
            >
              ניקוי סינון
            </button>
          )}
          <button
            onClick={() => {
              void query.refetch();
              if (admin) void trips.refetch();
            }}
          >
            רענון
          </button>
          {admin && (
            <button
              disabled={exporting || !shown.length || searching || outdated}
              onClick={async () => {
                if (!window.confirm("להוריד קובץ עם פרטי הפניות שתואמות לסינון?")) return;
                setExporting(true);
                setMessage("");
                try {
                  const rows = await readCms("lead_export", exportSchema, filters);
                  if (!rows.every(matches)) {
                    setMessage("לא ניתן לייצא את תוצאות החיפוש כרגע. הפניות לא הורדו.");
                    return;
                  }
                  downloadLeads(rows);
                  setMessage("קובץ הפניות מוכן להורדה.");
                } catch (e) {
                  setMessage(friendlyError(e));
                } finally {
                  setExporting(false);
                }
              }}
            >
              ייצוא הפניות המסוננות ל־CSV
            </button>
          )}
        </div>
      </div>
      {searching && <small role="status">מחפשים פניות…</small>}
      {outdated && (
        <small role="status">
          גרסת הנתונים כאן מאפשרת חיפוש בעמוד הנוכחי בלבד. לייצוא יש לנקות את החיפוש.
        </small>
      )}
      {message && <p role="status">{message}</p>}
      <FetchState query={query} />
      {!searching && query.data && (
        <>
          {!query.data.rows.length && (
            <p className="ops-empty">
              {trash
                ? "אין פניות בסל שתואמות לסינון."
                : term || report || filter || due || assignee || form || origin || channel
                  ? "אין פניות שתואמות לסינון."
                  : "פניות מטופס צור קשר ומבקשות הצעה יופיעו כאן לאחר השליחה הראשונה."}
            </p>
          )}
          {query.data.rows.length > 0 && !shown.length && (
            <p className="ops-empty">לא נמצאו פניות שתואמות לחיפוש.</p>
          )}
          {shown.map((l) => (
            <LeadEditor
              key={l.id + ":" + l.version + ":" + l.delivery}
              linked={trips.data?.find((t) => t.lead === l.id)}
              row={l}
              staff={query.data!.staff}
              reload={async () => {
                await query.refetch();
              }}
            />
          ))}
          <Pager page={page} more={query.data.rows.length > 30} change={setPage} />
        </>
      )}
    </Module>
  );
}
function LeadEditor({
  linked,
  row,
  staff,
  reload,
}: {
  linked: Summary | undefined;
  row: Lead;
  staff: string[];
  reload: () => Promise<void>;
}) {
  const [status, setStatus] = useState(row.status),
    [assignee, setAssignee] = useState(row.assignee ?? ""),
    [date, setDate] = useState(row.follow_up ?? ""),
    [note, setNote] = useState("");
  const save = useSave();
  const go = useNavigate();
  const [starting, start] = useState(false),
    [issue, warn] = useState("");
  const client = useQueryClient();
  const canArchive = usePermissions().role === "admin";
  const library = Route.useRouteContext().cms.library;
  return (
    <details className="ops-lead">
      <summary>
        <strong>{row.payload["name"]}</strong>
        <span>
          {submittedFormName(row.form, row.attribution?.form_page, row.payload["source"])} ·{" "}
          {dateLabel(row.created_at)}
        </span>
        <span className="ops-status">{linked ? phases[linked.phase] : statuses[row.status]}</span>
        {!row.archived_at &&
          canArchive &&
          (linked || !["won", "irrelevant"].includes(row.status)) && (
            <b className="lead-intent">{linked ? "עסקה #" + linked.id : "אפשר לפתוח עסקה"}</b>
          )}
        {row.follow_up && <span>מעקב {dateLabel(row.follow_up)}</span>}
      </summary>
      <div className="ops-detail">
        <a href={"tel:" + row.payload["phone"]}>{row.payload["phone"]}</a>
        {!row.archived_at && canArchive && (
          <div className="ops-controls">
            {linked ? (
              <Link className="p-btn p-btn-primary" to="/admin/trips" search={{ id: linked.id }}>
                לעסקה #{linked.id} · {phases[linked.phase]}
              </Link>
            ) : (
              !["won", "irrelevant"].includes(row.status) && (
                <button
                  type="button"
                  className="p-btn p-btn-primary"
                  disabled={starting}
                  onClick={async () => {
                    start(true);
                    warn("");
                    try {
                      const id = await tripAdmin<number>("create", { lead: row.id });
                      await client.invalidateQueries({
                        predicate: (q) =>
                          q.queryKey[0] === "operations" && q.queryKey.includes("trips"),
                      });
                      await go({ to: "/admin/trips", search: { id } });
                    } catch (e) {
                      warn(tripError(e));
                    } finally {
                      start(false);
                    }
                  }}
                >
                  פתיחת עסקה
                </button>
              )
            )}
            {issue && <span role="alert">{issue}</span>}
          </div>
        )}
        {linked && <small>סטטוס הפנייה מתעדכן אוטומטית לפי השלב בעסקה.</small>}
        <dl className="ops-dl">
          {row.form !== "manual" && (
            <>
              <dt>עמוד הפניה</dt>
              <dd>{pageName(row.origin_page, library)}</dd>
            </>
          )}
          <dt>מקור הגעה</dt>
          <dd>{row.channel === "direct" ? "ישיר" : row.channel}</dd>
          {row.attribution && (
            <>
              <dt>עמוד השליחה</dt>
              <dd>{pageName(row.attribution.form_page, library)}</dd>
              <dt>עמוד הכניסה</dt>
              <dd>{pageName(row.attribution.landing_page, library)}</dd>
              {Object.entries(row.attribution.campaign).map(([k, v]) => (
                <div key={k}>
                  <dt>
                    {{
                      utm_source: "מקור הקמפיין",
                      utm_medium: "אמצעי הגעה",
                      utm_campaign: "קמפיין",
                    }[k] ?? k}
                  </dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </>
          )}
          {Object.entries(fieldNames)
            .filter(([k]) => row.payload[k])
            .map(([k, label]) => (
              <div key={k}>
                <dt>{k === "note" && row.form === "manual" ? "פרטי הפנייה" : label}</dt>
                <dd>{row.payload[k]}</dd>
              </div>
            ))}
        </dl>
        {!row.archived_at && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save.run(async () => {
                await editCms("lead", row.id, row.version, {
                  status,
                  assignee,
                  follow_up: date,
                  note,
                });
                await reload();
              });
            }}
          >
            <div className="ops-controls">
              <label>
                סטטוס הפנייה
                <select
                  disabled={!!linked}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Status)}
                >
                  {Object.entries(statuses).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                באחריות
                <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                  <option value="">טרם שויך</option>
                  {assignee && !staff.includes(assignee) && (
                    <option value={assignee}>{assignee} (טיפול קודם)</option>
                  )}
                  {staff.map((email) => (
                    <option key={email}>{email}</option>
                  ))}
                </select>
              </label>
              <label>
                תאריך מעקב
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
            </div>
            <label>
              הוספת הערה פנימית
              <textarea
                rows={2}
                maxLength={4000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button disabled={save.saving}>שמירת הפנייה</button>
          </form>
        )}
        {row.notes.length > 0 && (
          <div>
            <h3>הערות פנימיות</h3>
            {row.notes.map((n, i) => (
              <p key={i}>
                <bdi>{n.actor}</bdi> · {dateLabel(n.created_at)}
                <br />
                {n.body}
              </p>
            ))}
          </div>
        )}
        {row.form !== "manual" && (
          <small>{mailStatus[row.delivery] ?? "הפנייה נשמרה במערכת"}</small>
        )}
        {canArchive && (
          <button
            disabled={save.saving}
            onClick={() => {
              if (
                !window.confirm(
                  row.archived_at
                    ? "להחזיר את הפנייה לרשימת הפניות הפעילות?"
                    : "להעביר את הפנייה לסל המיחזור?",
                )
              )
                return;
              void save.run(async () => {
                await editCms(
                  row.archived_at ? "lead_recover" : "lead_trash",
                  row.id,
                  row.version,
                  {},
                );
                await reload();
              });
            }}
          >
            {row.archived_at ? "שחזור הפנייה" : "העברה לסל המיחזור"}
          </button>
        )}
        <p role="status">{save.message}</p>
      </div>
    </details>
  );
}
