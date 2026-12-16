import { useEffect, useState } from "react";
import { File, Search } from "lucide-react";
import { assetSchema, catalog, type MediaAsset, type PhotoMeta } from "@/lib/media-catalog";
import { formatBytes, type MediaUse } from "@/lib/media-formats";
import { bundledMediaUrl } from "@/lib/site-media";
export function MediaMetadata({
  asset,
  saved,
}: {
  asset: MediaAsset;
  saved: (a: MediaAsset) => void;
}) {
  const [meta, set] = useState(asset.meta),
    [note, message] = useState(""),
    [busy, wait] = useState(false);
  const image = asset.mime.startsWith("image/");
  const field = (key: keyof Omit<PhotoMeta, "decorative">, label: string) => (
    <label key={key}>
      {label}
      <input
        value={meta[key]}
        maxLength={
          key === "alt"
            ? 400
            : key === "description"
              ? 1200
              : key === "source" || key === "licenseUrl"
                ? 1600
                : 200
        }
        disabled={key === "alt" && meta.decorative}
        onChange={(e) => set({ ...meta, [key]: e.target.value })}
      />
    </label>
  );
  return (
    <div className="cms-meta">
      {field("title", "כותרת המדיה")}
      {image && (
        <>
          {field("alt", "טקסט חלופי (ALT)")}
          <label className="ops-check">
            <input
              type="checkbox"
              checked={meta.decorative}
              onChange={(e) => set({ ...meta, decorative: e.target.checked })}
            />
            התמונה לקישוט בלבד
          </label>
        </>
      )}
      {field("caption", "כיתוב שיופיע באתר")}
      {field("description", "תיאור המדיה")}
      <details>
        <summary>קרדיט ורישיון</summary>
        {field("credit", "צלם או יוצרת")}
        {field("source", "קישור למקור")}
        {field("license", "שם הרישיון")}
        {field("licenseUrl", "קישור לרישיון")}
      </details>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          wait(true);
          try {
            const a = await catalog(
              "update",
              {
                path: asset.path,
                revision: asset.revision,
                meta: { ...meta, alt: meta.decorative ? "" : meta.alt },
              },
              assetSchema,
            );
            saved(a);
            message("פרטי המדיה נשמרו");
          } catch {
            message("השמירה לא הושלמה. בדקו את הכתובת או רעננו את הגרסה.");
          } finally {
            wait(false);
          }
        }}
      >
        שמירת פרטי המדיה
      </button>
      <small role="status">{note}</small>
    </div>
  );
}
export function MediaBrowser({
  use = "file",
  pick,
  refresh = 0,
  trash = false,
}: {
  use?: MediaUse;
  pick: (a: MediaAsset) => void;
  refresh?: number;
  trash?: boolean;
}) {
  const [search, setSearch] = useState(""),
    [offset, page] = useState(0),
    [rows, setRows] = useState<MediaAsset[]>([]),
    [error, fail] = useState(false),
    [busy, wait] = useState(true);
  useEffect(() => {
    let active = true;
    wait(true);
    fail(false);
    const t = setTimeout(() => {
      catalog("list", { use, search, offset, trash }, assetSchema.array())
        .then((a) => {
          if (active) {
            if (!a.length && offset > 0) page(Math.max(0, offset - 36));
            else setRows(a);
          }
        })
        .catch(() => {
          if (active) fail(true);
        })
        .finally(() => {
          if (active) wait(false);
        });
    }, 120);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [use, search, offset, refresh, trash]);
  return (
    <div className="cms-browser">
      <label>
        <Search size={15} />
        חיפוש במדיה
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            page(0);
          }}
        />
      </label>
      {busy ? (
        <small role="status">טוען מדיה…</small>
      ) : error ? (
        <p role="alert">טעינת המדיה נכשלה.</p>
      ) : rows.length === 0 ? (
        <p>{search ? "לא נמצאו קבצים בחיפוש הזה." : "כאן יופיעו הקבצים שתעלו לאתר."}</p>
      ) : (
        <div className="cms-assets">
          {rows.map((a) => (
            <button type="button" key={a.path} onClick={() => pick(a)}>
              {a.mime.startsWith("image/") ? (
                <img src={bundledMediaUrl(a.path) ?? a.path} alt="" loading="lazy" />
              ) : (
                <File aria-hidden />
              )}
              <strong>{a.meta.title || a.name}</strong>
              <small dir="ltr">{formatBytes(a.bytes)}</small>
            </button>
          ))}
        </div>
      )}
      {(offset > 0 || rows.length === 36) && (
        <div className="admin-actions">
          <button type="button" disabled={!offset} onClick={() => page(offset - 36)}>
            הקודם
          </button>
          <button type="button" disabled={rows.length < 36} onClick={() => page(offset + 36)}>
            הבא
          </button>
        </div>
      )}
    </div>
  );
}
