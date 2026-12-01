import { useEffect, useRef } from "react";
import { Accessibility, X } from "lucide-react";
import { bindReadingTools } from "@/lib/reading-tools";

export function AccessibilityTools() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    return root.current ? bindReadingTools(root.current) : undefined;
  }, []);
  return (
    <div data-reading-tools="" ref={root}>
      <button
        type="button"
        className="reading-launch"
        hidden
        aria-haspopup="dialog"
        aria-controls="reading-panel"
        aria-label="פתיחת סרגל הנגישות"
      >
        <Accessibility aria-hidden="true" />
        <span>נגישות</span>
      </button>
      <dialog id="reading-panel" className="reading-panel" aria-labelledby="reading-title">
        <div className="reading-head">
          <h2 id="reading-title">התאמות נגישות</h2>
          <button type="button" data-reading-close="" aria-label="סגירת סרגל הנגישות">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="reading-body">
          <label className="reading-size">
            גודל הכתב בקריאה
            <select name="size" defaultValue="normal">
              <option value="normal">רגיל</option>
              <option value="large">גדול</option>
              <option value="larger">גדול מאוד</option>
            </select>
          </label>
          <label>
            <input type="checkbox" name="spacing" />
            ריווח שורות ומילים בקריאה
          </label>
          <label>
            <input type="checkbox" name="contrast" />
            ניגודיות גבוהה בטקסט לקריאה
          </label>
          <label>
            <input type="checkbox" name="links" />
            הדגשת קישורים בקו תחתון
          </label>
          <label>
            <input type="checkbox" name="motion" aria-describedby="reading-motion-help" />
            הפחתת תנועה
          </label>
          <p id="reading-motion-help">אם במכשיר מופעלת הפחתת תנועה, האתר מכבד אותה אוטומטית.</p>
          <div className="reading-actions">
            <button type="button" data-reading-reset="">
              איפוס ההתאמות
            </button>
            <a href="/accessibility">הצהרת נגישות</a>
          </div>
          <span className="sr-only" role="status" data-reading-status="" />
        </div>
      </dialog>
    </div>
  );
}
