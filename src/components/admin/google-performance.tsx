import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { usePermissions } from "@/lib/team";
import { integrationsSchema } from "@/lib/cms";
import { useSection } from "@/hooks/use-operations";
import { fetchReports, type Traffic } from "@/lib/google-reports";
import { FetchState } from "./operations";
type OAuthReply = { access_token?: string; error?: string };
type GoogleSdk = {
  accounts: {
    oauth2: {
      initTokenClient: (options: {
        client_id: string;
        scope: string;
        callback: (r: OAuthReply) => void;
        error_callback: () => void;
      }) => { requestAccessToken: () => void };
    };
  };
};
declare global {
  interface Window {
    google?: GoogleSdk;
  }
}
export function GooglePerformance({
  days,
  trends = false,
  children,
}: {
  days: number;
  trends?: boolean;
  children: (traffic: Traffic | null) => ReactNode;
}) {
  const access = usePermissions();
  const q = useSection("analytics", integrationsSchema),
    cfg = q.data;
  const [sdk, setSdk] = useState<"waiting" | "ready" | "error">("waiting"),
    [token, setToken] = useState("");
  const [traffic, setTraffic] = useState<Traffic | null>(null),
    [refreshedAt, setRefreshedAt] = useState<Date | null>(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [attempt, setAttempt] = useState(0);
  const configured = !!(cfg?.googleClient && (cfg.property || cfg.searchProperty));
  useEffect(() => {
    if (!configured) return;
    if (window.google?.accounts.oauth2) {
      setSdk("ready");
      return;
    }
    setSdk("waiting");
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => setSdk("ready");
    script.onerror = () => setSdk("error");
    document.head.append(script);
    return () => script.remove();
  }, [configured, attempt]);
  useEffect(() => {
    const controller = new AbortController();
    if (!token || !cfg || !configured) {
      setTraffic(null);
      setRefreshedAt(null);
      setBusy(false);
      return;
    }
    setTraffic(null);
    setBusy(true);
    setMessage("");
    setRefreshedAt(null);
    void fetchReports(cfg, token, days, trends, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setTraffic(result);
        if (result.ga || result.search || result.daily.some((day) => Object.keys(day).length > 1))
          setRefreshedAt(new Date());
        if (result.errors.length)
          setMessage(
            "לא הצלחנו לטעון את הדוחות הבאים מ־Google. " +
              result.errors.join(", ") +
              ". נסו להתחבר מחדש עם חשבון שיש לו גישה לנכסים.",
          );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setMessage("לא הצלחנו להציג את הדוחות. נסו לרענן את הנתונים.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [token, cfg, configured, days, attempt, trends]);
  function connect() {
    if (!window.google || !cfg?.googleClient) return;
    const scope = [
      cfg.property && "https://www.googleapis.com/auth/analytics.readonly",
      cfg.searchProperty && "https://www.googleapis.com/auth/webmasters.readonly",
    ]
      .filter(Boolean)
      .join(" ");
    window.google.accounts.oauth2
      .initTokenClient({
        client_id: cfg.googleClient,
        scope,
        callback: (r) => {
          if (r.access_token) {
            setToken(r.access_token);
            setAttempt((n) => n + 1);
          } else setMessage("Google לא אישר גישה לקריאה.");
        },
        error_callback: () => setMessage("החיבור ל־Google לא הושלם."),
      })
      .requestAccessToken();
  }
  return (
    <>
      <FetchState query={q} />
      {cfg && (
        <div className="ops-panel google-connection">
          <h3>נתוני Google</h3>
          {configured ? (
            <>
              {!token && (
                <p>
                  בחרו חשבון עם הרשאת קריאה כדי לראות נתונים מ־Google Analytics ומ־Search Console עד
                  אתמול.
                </p>
              )}
              <div className="ops-controls">
                <button disabled={sdk !== "ready" || busy} onClick={connect}>
                  {token ? "חיבור מחדש ל־Google" : "התחברות לנתוני Google"}
                </button>
                {sdk === "error" && <small role="alert">טעינת החיבור ל־Google נכשלה.</small>}
                {token && (
                  <button disabled={busy} onClick={() => setAttempt((n) => n + 1)}>
                    רענון הנתונים
                  </button>
                )}
              </div>
              {refreshedAt && (
                <small>
                  רענון אחרון {refreshedAt.toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" })}
                </small>
              )}
              {sdk === "error" && (
                <button onClick={() => setAttempt((n) => n + 1)}>טעינה מחדש של החיבור</button>
              )}
            </>
          ) : (
            <p>
              טרם חובר. כדי להציג צפיות וקליקים מחיפוש, הגדירו את נכסי Google ואת מזהה ההתחברות.{" "}
              {access.role === "admin" && <Link to="/admin/integrations">להגדרות החיבור</Link>}
            </p>
          )}
          {busy && <p role="status">טוענים נתונים מ־Google…</p>}
          {message && <p role="alert">{message}</p>}
        </div>
      )}
      {children(traffic)}
    </>
  );
}
