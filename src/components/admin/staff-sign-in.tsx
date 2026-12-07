import { useState } from "react";
import { lovable } from "@/integrations/lovable";
import { adminEntry } from "@/lib/admin-address";

export function StaffSignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function start() {
    setBusy(true);
    setError(false);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: new URL(adminEntry, window.location.origin).href,
      });
      if (result.error) setError(true);
      if (result.redirected) return;
    } catch {
      setError(true);
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        className="p-btn p-btn-primary staff-sign-in"
        disabled={busy}
        onClick={start}
      >
        <GoogleMark />
        {busy ? "מתחברים…" : "התחברות עם Google"}
      </button>
      {error && <p role="alert">הכניסה לא הושלמה. בחרו בחשבון Google שקיבל גישה ונסו שוב.</p>}
    </>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22" focusable="false" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.3 17.6 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-2.8-.4-4.1H24v8.4h12.5c-.3 2.1-1.6 5.2-4.7 7.3l7.6 5.9c4.5-4.2 6.7-10.3 6.7-17.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.4 28.7A14.7 14.7 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.2 0 11.5-2 15.4-5.6l-7.6-5.9c-2 1.4-4.8 2.4-7.8 2.4-6.4 0-11.7-3.8-13.6-9.2l-7.8 6.1C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}
