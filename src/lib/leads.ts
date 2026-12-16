import { useRef, useState } from "react";
import { formAttribution } from "./form-attribution";
import { formTrap } from "./form-trap";
import { WHATSAPP_NUMBER } from "./contact-numbers";
import { measureLead } from "./site-measurement";
export { WHATSAPP_NUMBER, CONTACT_PHONE } from "./contact-numbers";
export const CONTACT_EMAIL = "hashvilhaze@gmail.com";

export const WHATSAPP_DEFAULT_MESSAGE =
  "היי אוהד, הגעתי דרך האתר השביל הזה ואשמח להתייעץ איתך על טיול בהימלאיה.";

export function whatsappHref(message: string = WHATSAPP_DEFAULT_MESSAGE): string | null {
  if (!WHATSAPP_NUMBER) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export type LeadPayload = Record<string, string> & { source: string };

export type LeadResult = "sent" | "failed" | "limited";
export const leadLimitMessage =
  "התקבלו כמה פניות בזמן קצר. הפרטים שמילאתם נשארו בטופס. אפשר להמתין כמה דקות ולנסות שוב, או לכתוב לי בוואטסאפ.";
export class LeadRateLimitError extends Error {}
export async function deliverLead(
  kind: "contact" | "quote",
  ticket: string,
  payload: LeadPayload,
  challenge: string,
  website: string,
) {
  const args = {
    ticket,
    form_kind: kind,
    ...formAttribution(),
    fields: payload,
    challenge,
    [formTrap]: website,
  };
  for (let i = 0; i < 14; i++) {
    const response = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Form-Receipt": "1" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(18000),
    });
    if (response.status === 429) throw new LeadRateLimitError();
    if (!response.ok) throw Error("Submission failed");
    const data: unknown = await response.json();
    if (data === true) {
      if (!website) measureLead(kind);
      return "/thank-you";
    }
    if (
      data &&
      typeof data === "object" &&
      "redirect" in data &&
      typeof data.redirect === "string" &&
      (data.redirect === "" || /^\/(?!\/)[a-z0-9/-]*$/.test(data.redirect))
    ) {
      if (!website) measureLead(kind);
      return data.redirect;
    }
    if (data !== false) throw Error("Missing submission receipt");
    await new Promise((r) => setTimeout(r, 900));
  }
  throw Error("Verification timed out");
}

export function useLeadSubmission(kind: "contact" | "quote") {
  const last = useRef<{ key: string; id: string } | null>(null);
  const pending = useRef<Promise<LeadResult> | null>(null);
  const [attempt, setAttempt] = useState(0);
  async function submitLead(payload: LeadPayload, form: HTMLFormElement): Promise<LeadResult> {
    if (pending.current) return pending.current;
    const key = JSON.stringify(payload);
    if (last.current?.key !== key) last.current = { key, id: crypto.randomUUID() };
    const ticket = last.current.id;
    const data = new FormData(form);
    const challenge = String(data.get("cf-turnstile-response") ?? "");
    const send = async (): Promise<LeadResult> => {
      try {
        const target = await deliverLead(
          kind,
          ticket,
          payload,
          challenge,
          String(data.get(formTrap) ?? ""),
        );
        if (target) window.location.assign(target);
        last.current = null;
        return "sent";
      } catch (error) {
        setAttempt((n) => n + 1);
        return error instanceof LeadRateLimitError ? "limited" : "failed";
      }
    };
    pending.current = send();
    try {
      return await pending.current;
    } finally {
      pending.current = null;
    }
  }
  return { submitLead, attempt };
}
