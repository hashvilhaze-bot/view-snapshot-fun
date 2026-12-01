import { useEffect, useRef } from "react";
import {
  Accessibility,
  ALargeSmall,
  Check,
  Contrast,
  Link2,
  Pause,
  RotateCcw,
  Rows3,
  X,
} from "lucide-react";
import { WhatsappIcon } from "./whatsapp-icon";
import { whatsappHref } from "@/lib/leads";
import { bindReadingTools } from "@/lib/reading-tools";

export function AccessibilityTools() {
  const root = useRef<HTMLDivElement>(null);
  const wa = whatsappHref();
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
      {wa && (
        <a
          className="wa-launch"
          href={wa}
          aria-label="לכתוב לאוהד בוואטסאפ"
          title="לכתוב לאוהד בוואטסאפ"
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsappIcon />
        </a>
      )}
      <dialog id="reading-panel" className="reading-panel" aria-labelledby="reading-title">
        <div className="reading-head">
          <h2 id="reading-title">
            <Accessibility aria-hidden="true" /> התאמות נגישות
          </h2>
          <button type="button" data-reading-close="" aria-label="סגירת סרגל הנגישות">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="reading-body">
          <label className="reading-size">
            <span className="reading-label">
              <ALargeSmall aria-hidden="true" />
              גודל הכתב והכותרות
            </span>
            <select name="size" defaultValue="normal">
              <option value="normal">רגיל</option>
              <option value="large">גדול</option>
              <option value="larger">גדול מאוד</option>
            </select>
          </label>
          <div className="reading-tiles">
            {(
              [
                ["spacing", "ריווח שורות ומילים", Rows3],
                ["contrast", "ניגודיות גבוהה", Contrast],
                ["links", "הדגשת קישורים", Link2],
                ["motion", "הפחתת תנועה", Pause],
              ] as const
            ).map(([name, label, Icon]) => (
              <label className="reading-tile" key={name}>
                <input
                  type="checkbox"
                  name={name}
                  aria-describedby={name === "motion" ? "reading-motion-help" : undefined}
                />
                <span className="reading-symbol">
                  <Icon aria-hidden="true" />
                </span>
                <span>{label}</span>
                <Check className="reading-selected" aria-hidden="true" />
              </label>
            ))}
          </div>
          <p id="reading-motion-help">אם במכשיר מופעלת הפחתת תנועה, האתר מכבד אותה אוטומטית.</p>
          <div className="reading-actions">
            <button type="button" data-reading-reset="">
              <RotateCcw aria-hidden="true" /> איפוס ההתאמות
            </button>
            <a href="/accessibility">הצהרת נגישות</a>
          </div>
          <span className="sr-only" role="status" data-reading-status="" />
        </div>
      </dialog>
    </div>
  );
}
