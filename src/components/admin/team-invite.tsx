import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { teamRequest } from "@/lib/team";
export function TeamInvite({
  token,
  email,
  signOut,
  finish,
}: {
  token: string;
  email: string | undefined;
  signOut: () => Promise<void>;
  finish: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function join() {
    setBusy(true);
    setMessage("");
    try {
      await teamRequest("accept", z.null(), { invite_token: token });
      finish();
    } catch (e) {
      setMessage(
        e && typeof e === "object" && "code" in e && e.code === "42501"
          ? "ההזמנה אינה זמינה לחשבון הזה. בדקו שנכנסתם עם כתובת Google שהוזמנה. אם הקישור פג או בוטל, בקשו קישור חדש."
          : "החיבור לא הושלם. אפשר לנסות שוב.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ops-panel team-invite">
      <h2 className="p-h2">הצטרפות לצוות האתר</h2>
      {email ? (
        <>
          <p>
            החשבון המחובר הוא <bdi>{email}</bdi>.
          </p>
          <div className="admin-actions">
            <button className="p-btn p-btn-primary" disabled={busy} onClick={join}>
              קבלת ההזמנה
            </button>
            <button disabled={busy} onClick={() => void signOut()}>
              החלפת חשבון
            </button>
          </div>
        </>
      ) : (
        <>
          <p>כדי לקבל את ההזמנה, היכנסו עם חשבון Google שאליו היא נשלחה.</p>
          <Link className="p-btn p-btn-primary" to="/auth" search={{ next: "admin" }}>
            כניסה עם Google
          </Link>
        </>
      )}
      {message && <p role="alert">{message}</p>}
      <button disabled={busy} onClick={finish}>
        יציאה מההזמנה
      </button>
    </section>
  );
}
