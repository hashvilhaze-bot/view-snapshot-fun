import { useEffect, useRef, useState } from "react";
import { leadLimitMessage, useLeadSubmission } from "@/lib/leads";
import { VerificationWidget } from "./verification-widget";
import { PrivacyConsent } from "./contact-fields";
import { contactPayload } from "@/lib/contact-payload";
import { normalizeForm, type FormSettings } from "@/lib/page-presentation";
export function ManagedForm({
  config: storedConfig,
  compact = false,
  sitekey = "",
  contact = false,
}: {
  config: FormSettings;
  compact?: boolean;
  sitekey?: string;
  contact?: boolean;
}) {
  const config = normalizeForm(storedConfig);
  const { submitLead, attempt } = useLeadSubmission("contact"),
    [state, set] = useState("idle"),
    [ready, enable] = useState(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => enable(true), []);
  useEffect(() => {
    if (state === "sent") feedback.current?.focus();
  }, [state]);
  if (!config.enabled) return null;
  return (
    <div
      data-managed-form={JSON.stringify(storedConfig)}
      data-sitekey={sitekey}
      data-contact={contact ? "yes" : "no"}
      data-content-control="form"
      className="contact-form-panel cms-form"
    >
      <h2 className="p-h2">{config.title}</h2>
      {state === "sent" ? (
        <p role="status" ref={feedback} tabIndex={-1}>
          {config.success}
        </p>
      ) : (
        <form
          method="post"
          onSubmit={async (e) => {
            e.preventDefault();
            if (state === "sending") return;
            const form = e.currentTarget;
            if (!form.reportValidity()) return;
            const payload = contactPayload(new FormData(form), config, contact);
            if (!payload) {
              set("failed");
              return;
            }
            set("sending");
            const result = await submitLead(payload, form);
            set(result);
          }}
        >
          <fieldset disabled={!ready || state === "sending"}>
            {config.fields.map((f) => (
              <label key={f.key} data-field={f.key}>
                {f.label}
                {f.type === "textarea" ? (
                  <textarea
                    name={f.key}
                    required={f.required}
                    placeholder={f.placeholder}
                    rows={compact && f.key === "note" ? 1 : 4}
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
            <PrivacyConsent />
            <VerificationWidget sitekey={sitekey} attempt={attempt} />
            <button className="p-btn p-btn-primary" type="submit">
              {state === "sending" ? "הפנייה נשלחת…" : config.submit}
            </button>
          </fieldset>
          {state === "failed" && <p role="alert">הפנייה לא נשלחה. בדקו את הפרטים ונסו שוב.</p>}
          {state === "limited" && <p role="alert">{leadLimitMessage}</p>}
        </form>
      )}
    </div>
  );
}
