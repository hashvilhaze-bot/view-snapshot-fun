import type { FormSettings } from "./page-presentation";

export function contactPayload(data: FormData, config: FormSettings, contactPage: boolean) {
  if (data.get("privacyAccepted") !== "yes") return null;
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const note = [
    value("note"),
    ...config.fields
      .filter(
        (f) =>
          !["name", "phone", "email", "note", "privacyAccepted"].includes(f.key) && value(f.key),
      )
      .map((f) => f.label + ": " + value(f.key)),
  ]
    .filter(Boolean)
    .join("\n");
  return {
    source: contactPage ? "contact-page" : "page-form",
    name: value("name"),
    phone: value("phone"),
    email: value("email"),
    note,
    privacyAccepted: "yes",
  };
}
