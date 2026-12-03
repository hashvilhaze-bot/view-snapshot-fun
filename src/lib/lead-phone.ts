import plans from "./phone-number-lengths.json";

// National subscriber lengths by calling code, from libphonenumber-js 1.13.18.
// Keep the database check for new leads in sync when updating the numbering plans.
const lengths: Readonly<Record<string, readonly number[]>> = plans;
const israeliSubscriber = /^(?:[23489][0-9]{7}|[57][0-9]{8})$/;

export const phoneHint =
  "כתבו מספר טלפון כולל קידומת, למשל 050-1234567. למספר מחו״ל הוסיפו את קידומת המדינה.";

export function validLeadPhone(value: string): boolean {
  const text = value.replace(/[\u00A0\u202F]/g, " ").replace(/^ +| +$/g, "");
  if (text.length > 30 || !/^\+?[0-9(][0-9(). -]*[0-9)]$/.test(text)) return false;
  if (/[()]/.test(text.replace(/\([0-9]+\)/g, ""))) return false;
  const compact = text.replace(/[(). -]/g, "");
  if (compact.startsWith("0") && !compact.startsWith("00"))
    return israeliSubscriber.test(compact.slice(1));
  if (!/^(\+|00|972)/.test(compact)) return false;
  const digits = compact.replace(/^(?:\+|00)/, "");
  if (digits.startsWith("972")) return israeliSubscriber.test(digits.slice(3));
  if (digits.startsWith("1")) return /^1[2-9][0-9]{2}[2-9][0-9]{6}$/.test(digits);
  if (digits.length > 15) return false;
  for (const size of [1, 2, 3]) {
    const allowed = lengths[digits.slice(0, size)];
    if (allowed) return allowed.includes(digits.length - size);
  }
  return false;
}

export function validateFormPhones(form: HTMLFormElement) {
  for (const input of form.querySelectorAll<HTMLInputElement>(
    'input[type="tel"], input[name="phone"]',
  )) {
    if (input.disabled || (!input.value && !input.required) || validLeadPhone(input.value))
      continue;
    const description = input.ownerDocument.getElementById(
      input.getAttribute("aria-describedby") ?? "",
    );
    const feedback = description?.classList.contains("form-phone-error") ? description : null;
    if (!input.hasAttribute("aria-invalid")) {
      input.addEventListener(
        "input",
        () => {
          input.setCustomValidity("");
          input.removeAttribute("aria-invalid");
          if (feedback) {
            feedback.hidden = true;
            feedback.textContent = "";
          }
        },
        { once: true },
      );
    }
    input.setAttribute("aria-invalid", "true");
    if (feedback) {
      feedback.textContent = phoneHint;
      feedback.hidden = false;
      input.focus();
    } else {
      input.setCustomValidity(phoneHint);
      input.reportValidity();
    }
    return false;
  }
  return form.reportValidity();
}
