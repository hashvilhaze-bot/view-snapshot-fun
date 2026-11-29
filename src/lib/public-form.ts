import { deliverLead } from "./leads";
import { formSchema } from "./page-presentation";
export function bindPageForms() {
  for (const host of document.querySelectorAll<HTMLElement>("[data-managed-form]")) {
    const parsed = formSchema.safeParse(JSON.parse(host.dataset["managedForm"] || "null"));
    const form = host.querySelector("form"),
      fields = form?.querySelector("fieldset");
    if (!parsed.success || !form || !fields) continue;
    fields.disabled = false;
    const config = parsed.data;
    let last = "",
      ticket = crypto.randomUUID(),
      pending = false;
    const sitekey = host.dataset["sitekey"],
      box = form.querySelector<HTMLElement>('[aria-label="אימות הטופס"]');
    let widget: string | undefined;
    function verify() {
      if (box && sitekey && window.turnstile && !widget)
        widget = window.turnstile.render(box, { sitekey, action: "lead", language: "he" });
    }
    if (box && sitekey) {
      let script = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
      if (!script) {
        script = document.createElement("script");
        script.dataset["turnstile"] = "";
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        document.head.append(script);
      }
      script.addEventListener("load", verify, { once: true });
      verify();
    }
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (pending) return;
      const data = new FormData(form),
        val = (k: string) => String(data.get(k) ?? "").trim();
      const note = [
        val("note"),
        ...config.fields
          .filter((f) => !["name", "phone", "email", "note"].includes(f.key) && val(f.key))
          .map((f) => f.label + ": " + val(f.key)),
      ]
        .filter(Boolean)
        .join("\n");
      const payload = {
        source: host.dataset["contact"] === "yes" ? "contact-page" : "page-form",
        name: val("name"),
        phone: val("phone"),
        email: val("email"),
        note,
      };
      const key = JSON.stringify(payload);
      if (key !== last) {
        last = key;
        ticket = crypto.randomUUID();
      }
      pending = true;
      fields.disabled = true;
      form.setAttribute("aria-busy", "true");
      try {
        await deliverLead("contact", ticket, payload, val("cf-turnstile-response"));
        const message = document.createElement("p");
        message.setAttribute("role", "status");
        message.textContent = config.success;
        form.replaceWith(message);
      } catch {
        let error = form.querySelector('[role="alert"]');
        if (!error) {
          error = document.createElement("p");
          error.setAttribute("role", "alert");
          form.append(error);
        }
        error.textContent = "הפנייה לא נשלחה. בדקו את הפרטים ונסו שוב.";
        if (widget) {
          window.turnstile?.remove(widget);
          widget = undefined;
          verify();
        }
      } finally {
        pending = false;
        fields.disabled = false;
        form.removeAttribute("aria-busy");
      }
    });
  }
}
