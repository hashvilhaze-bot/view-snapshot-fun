import { createFileRoute } from "@tanstack/react-router";
import { adminEntry } from "@/lib/admin-address";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Module, FetchState } from "@/components/admin/operations";
import { useAuth } from "@/hooks/use-auth";
import {
  contentTypes,
  inviteReply,
  membersSchema,
  roles,
  teamRequest,
  type Member,
  type Permissions,
} from "@/lib/team";
import { dateLabel, friendlyError } from "@/lib/cms";

export const Route = createFileRoute("/admin/users")({ component: Users });
const defaultGrant: Permissions = { role: "content_editor", types: ["trek"], crm: false };
const descriptions = {
  admin: "ניהול כל התוכן, הפניות, המשתמשים והחיבורים.",
  site_editor: "עריכת עמודים ותוכן האתר. אפשר להוסיף גישה לפניות.",
  content_editor: "עריכה ופרסום בסוגי התוכן שתבחרו.",
};
const stateLabel = { active: "פעיל", invited: "ממתין להצטרפות", disabled: "מושבת" };
type Operation = "invite" | "update" | "renew" | "disable";
function PermissionsFields({
  grant,
  change,
}: {
  grant: Permissions;
  change: (v: Permissions) => void;
}) {
  return (
    <>
      <label>
        תפקיד
        <select
          aria-label="תפקיד"
          value={grant.role}
          onChange={(e) => {
            const role = e.target.value as Permissions["role"];
            change({
              role,
              types: role === "content_editor" ? (grant.types.length ? grant.types : ["trek"]) : [],
              crm: role === "admin",
            });
          }}
        >
          {Object.entries(roles).map(([r, name]) => (
            <option key={r} value={r}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <p>{descriptions[grant.role]}</p>
      {grant.role === "content_editor" && (
        <fieldset className="team-types">
          <legend>סוגי תוכן לעריכה</legend>
          {Object.entries(contentTypes).map(([k, label]) => {
            const type = k as Permissions["types"][number];
            return (
              <label className="ops-check" key={k}>
                <input
                  type="checkbox"
                  checked={grant.types.includes(type)}
                  onChange={(e) =>
                    change({
                      ...grant,
                      types: e.target.checked
                        ? [...grant.types, type]
                        : grant.types.filter((t) => t !== type),
                    })
                  }
                />
                {label}
              </label>
            );
          })}
        </fieldset>
      )}
      {grant.role === "site_editor" && (
        <label className="ops-check">
          <input
            type="checkbox"
            checked={grant.crm}
            onChange={(e) => change({ ...grant, crm: e.target.checked })}
          />
          גישה לפניות אישיות ולהערות פנימיות
        </label>
      )}
    </>
  );
}
function Users() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ["team-users", user?.id],
    queryFn: () => teamRequest("users", membersSchema),
    enabled: !!user,
    retry: false,
  });
  const [form, setForm] = useState<{ op: "invite" | "update"; member: Member | null } | null>(null);
  const [email, setEmail] = useState(""),
    [grant, setGrant] = useState<Permissions>(defaultGrant);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [issued, setIssued] = useState<{ url: string; email: string; expires: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  function open(op: "invite" | "update", member: Member | null) {
    setForm({ op, member });
    setEmail(member?.email ?? "");
    setGrant(member ? { role: member.role, types: member.types, crm: member.crm } : defaultGrant);
    setIssued(null);
    setMessage("");
    setCopied(false);
  }
  async function apply(
    operation: Operation,
    target: string,
    expected: number,
    permissions?: Permissions,
  ) {
    if (busy) return;
    setBusy(true);
    setIssued(null);
    setCopied(false);
    setMessage("");
    try {
      const res = await teamRequest("users", inviteReply, {
        operation,
        member_email: target,
        expected,
        ...(permissions ? { permissions } : {}),
      });
      if (res.token && res.expires) {
        const link = new URL(adminEntry, location.origin);
        link.hash = "invite=" + res.token;
        setIssued({ url: link.href, expires: res.expires, email: target });
      } else setMessage(operation === "disable" ? "הגישה לחשבון הוסרה." : "ההרשאות עודכנו.");
      setForm(null);
      await q.refetch();
    } catch (e) {
      setMessage(friendlyError(e));
      await q.refetch();
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const addr = email.trim().toLowerCase();
    if (grant.role === "content_editor" && !grant.types.length) {
      setMessage("בחרו לפחות סוג תוכן אחד לעריכה.");
      return;
    }
    if (!form.member && q.data?.some((m) => m.email === addr)) {
      setMessage("הכתובת כבר ברשימת הצוות. בחרו את הפעולה בשורת המשתמש.");
      return;
    }
    void apply(form.op, addr, form.member?.version ?? 0, grant);
  }
  return (
    <Module
      title="משתמשים והרשאות"
      tools={
        <button
          className="p-btn p-btn-primary"
          disabled={busy}
          onClick={() => open("invite", null)}
        >
          הזמנת משתמש
        </button>
      }
    >
      <FetchState query={q} />
      {form && (
        <form className="ops-panel" onSubmit={submit}>
          <fieldset disabled={busy} className="team-fields">
            <legend>{form.op === "update" ? "עריכת הרשאות" : "הזמנה לצוות"}</legend>
            <label>
              כתובת Google
              <input
                autoFocus
                type="email"
                required
                maxLength={254}
                dir="ltr"
                value={email}
                readOnly={!!form.member}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <PermissionsFields grant={grant} change={setGrant} />
            <div className="admin-actions">
              <button className="p-btn p-btn-primary" type="submit">
                {form.op === "update" ? "שמירת ההרשאות" : "יצירת קישור הזמנה"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm(null);
                  setMessage("");
                }}
              >
                ביטול
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {issued && (
        <section className="ops-panel team-share">
          <h3>
            קישור להזמנה של <bdi>{issued.email}</bdi>
          </h3>
          <p>
            העתיקו את הקישור ושלחו אותו למשתמש. הוא זמין להצטרפות אחת עד {dateLabel(issued.expires)}
            .
          </p>
          <label>
            קישור הזמנה
            <input dir="ltr" readOnly value={issued.url} onFocus={(e) => e.target.select()} />
          </label>
          <div className="admin-actions">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(issued.url);
                  setCopied(true);
                } catch {
                  setMessage("אפשר לסמן את הקישור ולהעתיק אותו משדה הכתובת.");
                }
              }}
            >
              {copied ? "הקישור הועתק" : "העתקת הקישור"}
            </button>
            <button onClick={() => setIssued(null)}>סיום</button>
          </div>
        </section>
      )}
      {message && <p role="status">{message}</p>}
      {q.data && (
        <ul className="team-list" aria-label="חברי הצוות">
          {q.data.map((m) => {
            const self = m.email === user?.email?.toLowerCase();
            const expired =
              m.state === "invited" && m.expires && Date.parse(m.expires) <= Date.now();
            return (
              <li className="ops-panel team-member" key={m.email}>
                <div className="team-identity">
                  <strong>
                    <bdi>{m.email}</bdi>
                  </strong>
                  <span className="ops-status">
                    {expired ? "תוקף ההזמנה פג" : stateLabel[m.state]}
                  </span>
                </div>
                <p>
                  {roles[m.role]}
                  {m.role === "content_editor"
                    ? " · " + m.types.map((t) => contentTypes[t]).join(", ")
                    : ""}
                  {m.crm ? " · גישה לפניות" : ""}
                </p>
                {self ? (
                  <small>החשבון שלך</small>
                ) : (
                  <div className="admin-actions">
                    {m.state === "active" && (
                      <button disabled={busy} onClick={() => open("update", m)}>
                        עריכת הרשאות
                      </button>
                    )}
                    {m.state === "disabled" && (
                      <button disabled={busy} onClick={() => open("invite", m)}>
                        הזמנה מחדש
                      </button>
                    )}
                    {m.state === "invited" && (
                      <button
                        disabled={busy}
                        onClick={() => void apply("renew", m.email, m.version)}
                      >
                        יצירת קישור חדש
                      </button>
                    )}
                    {m.state !== "disabled" && (
                      <button
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              m.state === "invited"
                                ? "לבטל את ההזמנה של " + m.email + "?"
                                : "להשבית את הגישה לניהול של " + m.email + "?",
                            )
                          )
                            void apply("disable", m.email, m.version);
                        }}
                      >
                        {m.state === "invited" ? "ביטול הזמנה" : "השבתת גישה"}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Module>
  );
}
