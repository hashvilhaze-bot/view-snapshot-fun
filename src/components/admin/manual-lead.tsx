import { useState } from "react";
import { Plus, X } from "lucide-react";
import { editCms, friendlyError, statuses } from "@/lib/cms";
import { validateFormPhones } from "@/lib/lead-phone";

export function ManualLead({ staff, reload }: { staff: string[]; reload: () => void }) {
  const [ticket, open] = useState(""),
    [saving, setSaving] = useState(false),
    [note, setNote] = useState("");
  return (
    <div>
      <button
        className="p-btn p-btn-primary"
        type="button"
        disabled={saving}
        aria-expanded={!!ticket}
        onClick={() => {
          open(ticket ? "" : crypto.randomUUID());
          setNote("");
        }}
      >
        {ticket ? (
          <>
            <X size={16} />
            סגירה
          </>
        ) : (
          <>
            <Plus size={16} />
            הוספת פנייה ידנית
          </>
        )}
      </button>
      {ticket && (
        <form
          className="ops-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            if (saving || !validateFormPhones(e.currentTarget)) return;
            const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<
              string,
              string
            >;
            if (!values["name"]?.trim()) {
              setNote("כתבו את שם הפונה.");
              return;
            }
            setSaving(true);
            setNote("");
            try {
              await editCms("manual_lead", ticket, 0, values);
              open("");
              setNote("הפנייה נוספה לניהול הלידים.");
              reload();
            } catch (err) {
              setNote(friendlyError(err));
            } finally {
              setSaving(false);
            }
          }}
        >
          <h3>פנייה שהתקבלה מחוץ לאתר</h3>
          <small>הפנייה תישמר ברשימה ובדוחות. הפעולה אינה שולחת הודעה.</small>
          <div className="library-pair">
            <label>
              שם הפונה
              <input name="name" autoComplete="off" maxLength={160} required />
            </label>
            <label>
              טלפון
              <input name="phone" type="tel" dir="ltr" maxLength={30} autoComplete="off" required />
            </label>
          </div>
          <div className="library-pair">
            <label>
              איך פנו אלינו?
              <select name="channel">
                {["וואטסאפ", "טלפון", "המלצה", "אחר"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              מייל (אם ידוע)
              <input name="email" type="email" dir="ltr" autoComplete="off" maxLength={254} />
            </label>
          </div>
          <div className="library-pair">
            <label>
              סטטוס הפנייה
              <select name="status">
                {Object.entries(statuses).map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              שיוך למטפל
              <select name="assignee">
                <option value="">טרם שויך</option>
                {staff.map((email) => (
                  <option key={email}>{email}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            תאריך למעקב
            <input name="follow_up" type="date" />
          </label>
          <label>
            פרטי הפנייה
            <textarea rows={3} name="note" maxLength={4000} />
          </label>
          <div className="admin-actions">
            <button disabled={saving} type="submit">
              {saving ? "שומר…" : "שמירת פנייה חדשה"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                open("");
                setNote("");
              }}
            >
              ביטול
            </button>
          </div>
        </form>
      )}
      <p role="status">{note}</p>
    </div>
  );
}
