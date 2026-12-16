import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Module, FetchState } from "@/components/admin/operations";
import { FormMailPreview } from "@/components/admin/form-mail-preview";
import { useAuth } from "@/hooks/use-auth";
import { useSave } from "@/hooks/use-operations";
import { teamRequest } from "@/lib/team";
import {
  formActionsState,
  formScopes,
  mailFields,
  fieldKeys,
  type SavedRule,
  type FormActionsState,
} from "@/lib/form-actions";
import { publicPages } from "@/lib/site-pages";

export const Route = createFileRoute("/admin/form-actions")({ component: FormActions });
type SaveAction = (section: string, version: number, config: object) => Promise<void>;
function FormActions() {
  const { cms } = Route.useRouteContext(),
    { user } = useAuth(),
    client = useQueryClient();
  const key = ["operations", user?.id, "form-actions"];
  const query = useQuery({
    queryKey: key,
    queryFn: () => teamRequest("form-actions", formActionsState),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [scope, select] = useState<SavedRule["scope"]>("home");
  const save: SaveAction = async (section, expected, config) => {
    const state = await teamRequest("form-actions", formActionsState, {
      section,
      expected,
      config,
    });
    client.setQueryData(key, state);
  };
  const data = query.data,
    ready = !!data?.connection.sender && data.connection.hasKey,
    rule = data?.forms.find((v) => v.scope === scope);
  return (
    <Module title="פעולות טפסים">
      <FetchState query={query} />
      {data && rule && (
        <>
          <div className="ops-panel">
            <label>
              איזה טופס להגדיר?
              <select value={scope} onChange={(e) => select(e.target.value as SavedRule["scope"])}>
                {Object.entries(formScopes).map(([id, title]) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <div role="status" style={{ overflowWrap: "anywhere" }}>
              {ready ? (
                <>
                  <strong>
                    התראות במייל פעילות ב־{data.forms.filter((f) => f.notify).length} מתוך{" "}
                    {data.forms.length} סוגי טפסים
                  </strong>
                  <p>
                    {rule.notify ? (
                      <>
                        הפניות מהטופס הנבחר נשלחות אל{" "}
                        <bdi dir="ltr">{rule.recipients.join(", ")}</bdi>
                      </>
                    ) : (
                      "ההתראות לטופס הנבחר כבויות. הפניות נשמרות בניהול הלידים."
                    )}
                  </p>
                </>
              ) : (
                <p>כדי לקבל התראות יש להשלים את חיבור שירות המייל בתחתית העמוד.</p>
              )}
            </div>
          </div>
          <RuleEditor
            key={scope}
            initial={rule}
            sender={data.connection.sender}
            save={save}
            ready={ready}
            pages={publicPages(cms)}
            delivery={data.delivery[scope]}
          />
          <Connection initial={data.connection} save={save} />
        </>
      )}
    </Module>
  );
}
function Connection({
  initial,
  save,
}: {
  initial: FormActionsState["connection"];
  save: SaveAction;
}) {
  const [sender, setSender] = useState(initial.sender),
    [secret, setSecret] = useState(""),
    saving = useSave();
  return (
    <details className="ops-panel cms-fold" open={!initial.hasKey || undefined}>
      <summary>חיבור שירות המייל לכל הטפסים</summary>
      <form
        className="ops-settings"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          void saving.run(async () => {
            await save("connection", initial.version, {
              sender,
              ...(secret ? { key: secret } : {}),
            });
            setSecret("");
          });
        }}
      >
        <p>
          {initial.hasKey
            ? "מפתח שליחה שמור."
            : "כדי להפעיל התראות, חברו חשבון Resend עם דומיין שולח מאומת."}
        </p>
        <label>
          כתובת שולח מהדומיין המאומת
          <input
            type="email"
            required
            dir="ltr"
            value={sender}
            maxLength={254}
            onChange={(e) => setSender(e.target.value)}
          />
        </label>
        <label>
          {initial.hasKey ? "מפתח חדש להחלפת המפתח השמור" : "מפתח שליחה של Resend"}
          <input
            type="password"
            autoComplete="new-password"
            dir="ltr"
            required={!initial.hasKey}
            pattern="re_[A-Za-z0-9_\-]{5,}"
            maxLength={250}
            value={secret}
            onChange={(e) => setSecret(e.target.value.trim())}
          />
        </label>
        <button disabled={saving.saving}>שמירת חיבור המייל</button>
        <p role="status">{saving.message}</p>
      </form>
    </details>
  );
}
function RuleEditor({
  initial,
  sender,
  ready,
  pages,
  delivery,
  save,
}: {
  initial: SavedRule;
  sender: string;
  ready: boolean;
  pages: { path: string; name: string }[];
  delivery: FormActionsState["delivery"][string] | undefined;
  save: SaveAction;
}) {
  const [rule, setRule] = useState(initial),
    [recipients, setRecipients] = useState(initial.recipients.join(", ")),
    [fixed, setFixed] = useState(!!initial.reply_to),
    saving = useSave();
  const set = <K extends keyof SavedRule>(key: K, value: SavedRule[K]) =>
    setRule((r) => ({ ...r, [key]: value }));
  const addresses = Array.from(
    new Set(
      recipients
        .split(",")
        .map((address) => address.trim())
        .filter(Boolean),
    ),
  );
  return (
    <form
      className="ops-settings"
      onSubmit={(e) => {
        e.preventDefault();
        void saving.run(async () => {
          await save(initial.scope, rule.version, {
            ...rule,
            recipients: addresses,
            reply_to: fixed ? rule.reply_to : "",
          });
          set("version", rule.version + 1);
        });
      }}
    >
      <fieldset className="ops-panel">
        <legend>אחרי קליטת הפנייה</legend>
        <label>
          לאן מגיעים אחרי השליחה?
          <select value={rule.destination} onChange={(e) => set("destination", e.target.value)}>
            <option value="/thank-you">דף התודה של האתר</option>
            <option value="">הודעת אישור בתוך הטופס</option>
            {pages
              .filter((p) => p.path !== "/thank-you")
              .map((p) => (
                <option value={p.path} key={p.path}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        {rule.destination && (
          <a className="p-link" href={rule.destination} target="_blank" rel="noreferrer">
            צפייה בעמוד שנבחר
          </a>
        )}
      </fieldset>
      <fieldset className="ops-panel">
        <legend>התראה לצוות במייל</legend>
        <label className="ops-check">
          <input
            type="checkbox"
            disabled={!ready && !rule.notify}
            checked={rule.notify}
            onChange={(e) => set("notify", e.target.checked)}
          />
          שליחת התראה לצוות
        </label>
        {!ready && (
          <p>
            אפשר להכין ולשמור את נוסח ההתראה עכשיו. כדי להפעיל אותה, השלימו את חיבור שירות המייל
            בהמשך העמוד.
          </p>
        )}
        <label>
          נמענים
          <input
            type="email"
            multiple
            required
            aria-describedby="form-mail-recipients-hint"
            dir="ltr"
            value={recipients}
            onChange={(e) => setRecipients(e.target.value)}
          />
        </label>
        <small id="form-mail-recipients-hint">
          אפשר להזין עד עשר כתובות, עם פסיק בין כתובת לכתובת.
        </small>
        <label>
          שם השולח שיוצג בתיבה
          <input
            required
            maxLength={100}
            value={rule.sender_name}
            onChange={(e) => set("sender_name", e.target.value)}
          />
        </label>
        <label>
          נושא המייל
          <input
            required
            maxLength={180}
            value={rule.subject}
            onChange={(e) => set("subject", e.target.value)}
          />
        </label>
        <label>
          למי תגיע תשובה למייל?
          <select
            value={fixed ? "fixed" : "visitor"}
            onChange={(e) => setFixed(e.target.value === "fixed")}
          >
            <option value="visitor">למטייל או למטיילת שמילאו את הטופס</option>
            <option value="fixed">לכתובת קבועה</option>
          </select>
        </label>
        {fixed && (
          <label>
            כתובת קבועה לתשובות
            <input
              required
              type="email"
              dir="ltr"
              value={rule.reply_to}
              onChange={(e) => set("reply_to", e.target.value)}
            />
          </label>
        )}
        <label>
          פתיח המייל
          <textarea
            rows={2}
            maxLength={1500}
            value={rule.intro}
            onChange={(e) => set("intro", e.target.value)}
          />
        </label>
        <fieldset>
          <legend>פרטים שיופיעו במייל</legend>
          <div className="form-mail-fields">
            {fieldKeys
              .filter(
                (k) =>
                  initial.scope === "quote" ||
                  ![
                    "dates",
                    "travelers",
                    "selected",
                    "considered",
                    "quizAnswers",
                    "interests",
                    "contextSource",
                  ].includes(k),
              )
              .map((k) => (
                <label className="ops-check" key={k}>
                  <input
                    type="checkbox"
                    checked={rule.fields.includes(k)}
                    onChange={(e) =>
                      set(
                        "fields",
                        e.target.checked ? [...rule.fields, k] : rule.fields.filter((x) => x !== k),
                      )
                    }
                  />
                  {mailFields[k]}
                </label>
              ))}
          </div>
        </fieldset>
        {!rule.fields.length && <p role="alert">בחרו לפחות פרט אחד להודעה.</p>}
        <FormMailPreview rule={rule} sender={sender} recipients={addresses} fixedReply={fixed} />
        <p>
          ב־30 הימים האחרונים התקבלו אצל ספק המייל {delivery?.accepted ?? 0} התראות. ממתינות לשליחה{" "}
          {delivery?.waiting ?? 0}. נכשלו {delivery?.failed ?? 0}.
        </p>
      </fieldset>
      <button disabled={saving.saving || !rule.fields.length}>שמירת פעולות הטופס</button>
      <p role="status">{saving.message}</p>
    </form>
  );
}
