import { useId, type ComponentProps } from "react";
import { formTrap } from "@/lib/form-trap";

export function PhoneInput(props: ComponentProps<"input">) {
  const errorId = useId();
  return (
    <>
      <input
        {...props}
        type="tel"
        inputMode="tel"
        dir="ltr"
        maxLength={30}
        aria-describedby={errorId}
      />
      <small id={errorId} className="form-phone-error" hidden />
    </>
  );
}

export function FormHoneypot() {
  return (
    <div hidden inert aria-hidden="true" style={{ display: "none" }}>
      <label>
        אתר אינטרנט
        <input type="text" name={formTrap} tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function PrivacyConsent() {
  const id = useId();
  return (
    <div className="contact-policy">
      <input
        id={id}
        name="privacyAccepted"
        type="checkbox"
        value="yes"
        required
        aria-labelledby={id + "-label " + id + "-policy"}
      />
      <span>
        <label id={id + "-label"} htmlFor={id}>
          קראתי ואישרתי את
        </label>{" "}
        <a id={id + "-policy"} href="/privacy" target="_blank" rel="noopener noreferrer">
          מדיניות הפרטיות
        </a>
        . הפרטים ישמשו למענה לפנייה.
      </span>
    </div>
  );
}

export function ContactFields({ example = false }: { example?: boolean }) {
  const noteId = example ? "example-contact-note" : "contact-note";
  return (
    <>
      <label>
        שם
        <input name="name" required autoComplete={example ? "off" : "name"} maxLength={120} />
      </label>
      <label>
        טלפון לחזרה
        <input
          name="phone"
          required
          type="tel"
          autoComplete={example ? "off" : "tel"}
          dir="ltr"
          minLength={7}
          maxLength={24}
        />
      </label>
      <label>
        מייל
        <input
          name="email"
          required
          type="email"
          autoComplete={example ? "off" : "email"}
          dir="ltr"
          maxLength={254}
        />
      </label>
      <label htmlFor={noteId}>
        מה תרצו לשאול?
        <textarea id={noteId} name="note" required maxLength={3000} rows={4} />
      </label>
      <PrivacyConsent />
    </>
  );
}
