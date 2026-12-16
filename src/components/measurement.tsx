import { useEffect, useState } from "react";
import { Route as Root } from "@/routes/__root";
import { measure, choiceKey } from "@/lib/site-measurement";
export function Measurement({ path }: { path: string }) {
  const cfg = Root.useRouteContext().cms.integrations;
  const [choice, setChoice] = useState("loading");
  const isPublic = !/^\/(auth|profile|admin(?:-5452)?|pilot|design-guide)(\/|$)/.test(path);
  useEffect(() => {
    try {
      setChoice(localStorage.getItem(choiceKey) || "ask");
    } catch {
      setChoice("ask");
    }
  }, []);
  const save = (v: string) => {
    try {
      localStorage.setItem(choiceKey, v);
    } catch {
      /* Keep this choice for the current visit. */
    }
    setChoice(v);
  };
  useEffect(() => {
    measure({ ga: cfg.ga, pixel: cfg.pixel }, choice, isPublic, path);
  }, [cfg.ga, cfg.pixel, choice, isPublic, path]);
  if (!isPublic || (!cfg.ga && !cfg.pixel) || choice === "loading") return null;
  if (choice !== "ask")
    return path === "/privacy" ? (
      <button className="cms-choice" onClick={() => save("ask")}>
        שינוי העדפות מדידה
      </button>
    ) : null;
  return (
    <aside className="cms-consent" aria-label="העדפות מדידה">
      <p>
        אפשר למדוד ביקורים, לחיצות ליצירת קשר והשלמת שאלונים וטפסים כדי לעזור לי לשפר את האתר?{" "}
        <a href="/privacy">פרטים על הפרטיות</a>
      </p>
      <button onClick={() => save("allow")}>לאפשר מדידה</button>
      <button onClick={() => save("deny")}>להמשיך בלי מדידה</button>
    </aside>
  );
}
