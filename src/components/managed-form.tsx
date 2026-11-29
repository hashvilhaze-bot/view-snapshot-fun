import { useEffect, useState } from "react";
import { useLeadSubmission } from "@/lib/leads";
import { VerificationWidget } from "./verification-widget";
import { type FormSettings } from "@/lib/page-presentation";
export function ManagedForm({
  config,
  sitekey = "",
  contact = false,
}: {
  config: FormSettings;
  sitekey?: string;
  contact?: boolean;
}) {
  const { submitLead, attempt } = useLeadSubmission("contact"),
    [state, set] = useState("idle"),
    [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  if (!config.enabled) return null;
  return (
    <div
      data-managed-form={JSON.stringify(config)}
      data-sitekey={sitekey}
      data-contact={contact ? "yes" : "no"}
      data-content-control="form"
      className="contact-form-panel cms-form"
    >
      <h2 className="p-h2">{config.title}</h2>
      {state === "sent" ? (
        <p role="status">{config.success}</p>
      ) : (
        <form
          method="post"
          onSubmit={async (e) => {
            e.preventDefault();
            if (state === "sending") return;
            const form = e.currentTarget,
              data = new FormData(form),
              val = (k: string) => String(data.get(k) ?? "").trim();
            const note = [
              val("note"),
              ...config.fields
                .filter((f) => !["name", "phone", "email", "note"].includes(f.key) && val(f.key))
                .map((f) => f.label + ": " + val(f.key)),
            ]
              .filter(Boolean)
              .join("\n");
            if (!val("name") || !val("phone") || !note) {
              set("failed");
              return;
            }
            set("sending");
            const result = await submitLead(
              {
                source: contact ? "contact-page" : "page-form",
                name: val("name"),
                phone: val("phone"),
                email: val("email"),
                note,
              },
              form,
            );
            set(result);
          }}
        >
          <fieldset disabled={!ready || state === "sending"}>
            {config.fields.map((f) => (
              <label key={f.key}>
                {f.label}
                {f.type === "textarea" ? (
                  <textarea
                    name={f.key}
                    required={f.required}
                    placeholder={f.placeholder}
                    rows={4}
                    maxLength={3000}
                  />
                ) : f.type === "select" ? (
                  <select name={f.key} required={f.required}>
                    <option value="">{f.placeholder || "בחרו אפשרות"}</option>
                    {f.options.map((o, i) => (
                      <option key={i}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    name={f.key}
                    type={f.type}
                    required={f.required}
                    placeholder={f.placeholder}
                    dir={f.type === "tel" || f.type === "email" ? "ltr" : "auto"}
                    autoComplete={
                      ["name", "phone", "email"].includes(f.key)
                        ? f.key === "phone"
                          ? "tel"
                          : f.key
                        : "off"
                    }
                    maxLength={f.type === "tel" ? 24 : 254}
                    {...(f.type === "tel" ? { minLength: 7, inputMode: "tel" as const } : {})}
                  />
                )}
              </label>
            ))}
            <p className="contact-policy">
              הפרטים ישמשו למענה לפנייה. <a href="/privacy">פרטיות ופרטי הפנייה</a>
            </p>
            <VerificationWidget sitekey={sitekey} attempt={attempt} />
            <button className="p-btn p-btn-primary" type="submit">
              {state === "sending" ? "הפנייה נשלחת…" : config.submit}
            </button>
          </fieldset>
          {state === "failed" && <p role="alert">הפנייה לא נשלחה. בדקו את הפרטים ונסו שוב.</p>}
        </form>
      )}
    </div>
  );
}
