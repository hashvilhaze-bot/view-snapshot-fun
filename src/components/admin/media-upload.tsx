import { useEffect, useId, useRef, useState } from "react";
import { Upload, LoaderCircle } from "lucide-react";
import { accepts, formatBytes, type MediaUse } from "@/lib/media-formats";
import "./media-upload.css";
import { MediaMetadata, MediaBrowser } from "./media-browser";
import type { MediaAsset } from "@/lib/media-catalog";
const uploader = import.meta.env.SSR ? undefined : () => import("@/lib/media-upload");
type Props = {
  use: MediaUse;
  apply: (url: string, asset?: MediaAsset) => void;
  standalone?: boolean;
  share?: boolean;
  activity?: (delta: number) => void;
};
export function MediaUpload({ use, apply, share = false, activity, standalone = false }: Props) {
  const visibilityHint = useId();
  const [asset, setAsset] = useState<MediaAsset>(),
    [library, openLibrary] = useState(false);
  const picker = useRef<HTMLInputElement>(null),
    task = useRef<AbortController | null>(null);
  const callbacks = useRef({ apply, activity });
  callbacks.current = { apply, activity };
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState(""),
    [failed, setFailed] = useState(false);
  useEffect(() => () => task.current?.abort(), []);
  async function choose(file: File) {
    if (task.current || !uploader) return;
    const controller = new AbortController();
    task.current = controller;
    const activityChange = callbacks.current.activity;
    activityChange?.(1);
    setBusy(true);
    setFailed(false);
    setStatus("קורא את הקובץ…");
    try {
      const { uploadFile } = await uploader();
      const result = await uploadFile(file, use, share, controller.signal, (v) => {
        if (!controller.signal.aborted) setStatus(v);
      });
      controller.signal.throwIfAborted();
      setAsset(result.asset);
      callbacks.current.apply(result.url, result.asset);
      const saved = Math.round((1 - result.blob.size / file.size) * 100);
      setStatus(
        [
          "נשמר " +
            "\u2066" +
            result.ext.toUpperCase() +
            "\u2069" +
            " במשקל " +
            "\u2066" +
            formatBytes(result.blob.size) +
            "\u2069",
          saved > 0
            ? "חיסכון של " + saved + "% לעומת " + "\u2066" + formatBytes(file.size) + "\u2069"
            : result.blob.size === file.size
              ? "הקובץ נשמר במשקלו המקורי."
              : "הפורמט הותאם לתצוגה.",
          result.note,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    } catch (e) {
      if (!controller.signal.aborted) {
        setFailed(true);
        setStatus(
          e instanceof Error && /[א-ת]/.test(e.message)
            ? e.message
            : "העיבוד לא הושלם. בדקו שהקובץ נפתח במחשב ונסו שוב.",
        );
      }
    } finally {
      activityChange?.(-1);
      if (!controller.signal.aborted) {
        setBusy(false);
        task.current = null;
      }
    }
  }
  const label =
    use === "image"
      ? "העלאת תמונה מהמחשב"
      : use === "video"
        ? "העלאת סרטון מהמחשב"
        : "העלאת קובץ מהמחשב";
  return (
    <div className="cms-upload">
      <input
        ref={picker}
        type="file"
        hidden
        aria-label={label}
        accept={accepts(use)}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void choose(file);
        }}
      />
      <button
        type="button"
        className="cms-upload-button"
        disabled={busy}
        aria-describedby={visibilityHint}
        onClick={() => picker.current?.click()}
      >
        {busy ? (
          <LoaderCircle size={17} className="cms-upload-spin" aria-hidden />
        ) : (
          <Upload size={17} aria-hidden />
        )}
        {label}
      </button>
      <small id={visibilityHint}>
        מרגע ההעלאה, כל מי שיש לו קישור יכול לפתוח את הקובץ, גם כשהעמוד בטיוטה. העלו רק קבצים
        שמיועדים לפרסום.
      </small>
      {!status && (
        <small>
          {use === "file"
            ? "תמונה, וידאו, PDF, מסמך Office, מסלול GPX, קובץ טקסט או CSV"
            : use === "image"
              ? "JPG, PNG, WebP, AVIF, GIF או SVG"
              : "MP4, WebM או MOV"}{" "}
          · עד 50 MB
        </small>
      )}
      {!standalone && (
        <>
          <button
            type="button"
            className="ve-link"
            aria-expanded={library}
            onClick={() => openLibrary(!library)}
          >
            בחירה מספריית המדיה
          </button>
          {library && (
            <MediaBrowser
              use={use}
              pick={(a) => {
                setAsset(a);
                openLibrary(false);
                callbacks.current.apply(
                  a.path +
                    (a.mime.startsWith("image/") || a.mime.startsWith("video/")
                      ? ""
                      : "?name=" + encodeURIComponent(a.name)),
                  a,
                );
                setStatus("נבחר קובץ מספריית המדיה");
              }}
            />
          )}
          {asset && (
            <details>
              <summary>כותרת, תיאור ופרטי נגישות</summary>
              <MediaMetadata
                key={asset.path + asset.revision}
                asset={asset}
                saved={(a) => {
                  setAsset(a);
                  callbacks.current.apply(
                    a.path +
                      (a.mime.startsWith("image/") || a.mime.startsWith("video/")
                        ? ""
                        : "?name=" + encodeURIComponent(a.name)),
                    a,
                  );
                }}
              />
            </details>
          )}
        </>
      )}
      {status && (
        <small role={failed ? "alert" : "status"} dir="auto">
          {status}
        </small>
      )}
    </div>
  );
}
