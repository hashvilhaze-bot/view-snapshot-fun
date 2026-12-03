import { ChevronDown, Mail } from "lucide-react";
import { mailFields, type SavedRule } from "@/lib/form-actions";

const examplePages: Record<SavedRule["scope"], string> = {
  home: "/",
  contact: "/contact",
  quote: "/quote",
  page: "/treks/langtang-valley",
};

export function FormMailPreview({
  rule,
  sender,
  recipients,
  fixedReply,
}: {
  rule: SavedRule;
  sender: string;
  recipients: string[];
  fixedReply: boolean;
}) {
  const example: Record<keyof typeof mailFields, string> = {
    name: "טל לדוגמה",
    phone: "05X-XXX-XXXX",
    email: "tal@example.org",
    note: "נשמח לתכנן טיול שמשלב כמה ימי הליכה עם ביקור בכפרים.",
    dates: "אוקטובר",
    travelers: "2",
    selected: "טרק: עמק לנגטנג",
    considered: "עמק לנגטנג, פון היל",
    quizAnswers: "שבועיים בנפאל, בקצב נינוח",
    interests: "עמק לנגטנג",
    contextSource: "match",
    form_page: examplePages[rule.scope],
    origin_page: "/treks",
    channel: "google",
    privacyAccepted: "כן",
  };
  const replyTo = fixedReply ? rule.reply_to : example.email;
  return (
    <details className="form-mail-preview">
      <summary>
        <Mail aria-hidden="true" />
        תצוגה מקדימה של המייל
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className="mail-example">
        <p>כך תיראה התראה עם פרטי מטייל לדוגמה. התצוגה מתעדכנת בזמן העריכה.</p>
        <dl className="ops-dl">
          <dt>מאת</dt>
          <dd>
            {rule.sender_name}{" "}
            {sender ? <bdi dir="ltr">&lt;{sender}&gt;</bdi> : " (טרם הוגדרה כתובת שולח)"}
          </dd>
          <dt>אל</dt>
          <dd>
            {recipients.length ? <bdi dir="ltr">{recipients.join(", ")}</bdi> : "טרם הוגדרו נמענים"}
          </dd>
          <dt>כתובת לתשובה</dt>
          <dd>{replyTo ? <bdi dir="ltr">{replyTo}</bdi> : "טרם הוזנה כתובת לתשובה"}</dd>
          <dt>נושא</dt>
          <dd>{rule.subject || "טרם הוזן נושא"}</dd>
        </dl>
        <div className="mail-example-body">
          {rule.intro && <p>{rule.intro}</p>}
          {rule.fields.map((key) => (
            <p key={key}>
              {mailFields[key]}:{" "}
              <bdi
                dir={
                  key === "form_page" || key === "origin_page" || key === "phone" ? "ltr" : "auto"
                }
              >
                {example[key]}
              </bdi>
            </p>
          ))}
          {!rule.intro && !rule.fields.length && <p>{rule.subject}</p>}
        </div>
      </div>
    </details>
  );
}
