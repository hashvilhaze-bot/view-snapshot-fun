import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Module } from "@/components/admin/operations";
import { MediaBrowser, MediaMetadata } from "@/components/admin/media-browser";
import { MediaUpload } from "@/components/admin/media-upload";
import { usePermissions } from "@/lib/team";
import { bundledMediaUrl } from "@/lib/site-media";
import { catalog, assetSchema, type MediaAsset } from "@/lib/media-catalog";
export const Route = createFileRoute("/admin/media")({ component: MediaPage });
function MediaPage() {
  const canTrash = ["admin", "site_editor"].includes(usePermissions().role ?? "");
  const [trash, setTrash] = useState(false),
    [busy, wait] = useState(false),
    [message, notify] = useState("");
  const [selected, choose] = useState<MediaAsset>(),
    [refresh, reload] = useState(0);
  return (
    <Module title="ספריית מדיה">
      <section className="ops-panel">
        <MediaUpload
          use="file"
          standalone
          apply={(_url, asset) => {
            setTrash(false);
            choose(asset);
            reload((n) => n + 1);
          }}
        />
      </section>
      {canTrash && (
        <div className="ops-controls">
          <label>
            תיקיית מדיה
            <select
              value={trash ? "trash" : "active"}
              disabled={busy}
              onChange={(e) => {
                setTrash(e.target.value === "trash");
                choose(undefined);
                notify("");
              }}
            >
              <option value="active">כל הקבצים</option>
              <option value="trash">סל המיחזור</option>
            </select>
          </label>
          <span role="status">{message}</span>
        </div>
      )}
      <div className="ops-split">
        <section className="ops-panel">
          <MediaBrowser
            key={String(trash)}
            trash={trash}
            refresh={refresh}
            pick={(a) => {
              if (!busy) choose(a);
            }}
          />
        </section>
        {selected && (
          <section className="ops-panel">
            <h3>{selected.meta.title || selected.name}</h3>
            {selected.mime.startsWith("image/") && (
              <img
                className="cms-asset-preview"
                src={bundledMediaUrl(selected.path) ?? selected.path}
                alt={selected.meta.alt}
              />
            )}
            {canTrash && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (
                      !trash &&
                      !confirm("להעביר את הקובץ לסל המיחזור? קישורים קיימים ימשיכו לפעול.")
                    )
                      return;
                    wait(true);
                    try {
                      await catalog(
                        trash ? "restore" : "trash",
                        { path: selected.path, revision: selected.revision },
                        assetSchema,
                      );
                      choose(undefined);
                      notify(trash ? "הקובץ חזר לספרייה." : "הקובץ הועבר לסל המיחזור.");
                      reload((n) => n + 1);
                    } catch {
                      notify("לא ניתן לעדכן את הקובץ. רעננו ונסו שוב.");
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  {trash ? "שחזור לספרייה" : "העברה לסל המיחזור"}
                </button>
                <small>
                  העברה לסל מסתירה את הקובץ בבחירת מדיה. הוא נשאר זמין בעמודים ובקישורים קיימים.
                </small>
              </>
            )}
            {!trash && (
              <MediaMetadata
                key={selected.path + selected.revision}
                asset={selected}
                saved={(a) => {
                  choose(a);
                  reload((n) => n + 1);
                }}
              />
            )}
          </section>
        )}
      </div>
    </Module>
  );
}
