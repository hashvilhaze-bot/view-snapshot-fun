import { embedVideo, resolvedRatio, ratios, ratioNames, type Ratio } from "@/lib/video-source";
import { RichTextField } from "./paragraph-editor";
import type { RichSpan } from "@/lib/inline-text";
import { MediaUpload } from "./media-upload";
import { mediaSizes, type EditorialBlock } from "@/lib/editorial-blocks";
export function BlockFields({
  block: b,
  formats,
  change,
  activity,
}: {
  block: EditorialBlock;
  formats?: RichSpan[] | null | undefined;
  change: (b: EditorialBlock, runs?: RichSpan[]) => void;
  activity: (n: number) => void;
}) {
  if (b.type === "quote")
    return (
      <>
        <RichTextField
          label="טקסט הציטוט"
          value={b.text}
          formats={formats}
          change={(value, runs) => change({ ...b, text: value }, runs)}
        />
        <label>
          שם המצוטט או המקור
          <input value={b.credit} onChange={(e) => change({ ...b, credit: e.target.value })} />
        </label>
      </>
    );
  if (b.type === "button")
    return (
      <>
        <label>
          טקסט הכפתור
          <input value={b.label} onChange={(e) => change({ ...b, label: e.target.value })} />
        </label>
        <label>
          יעד הכפתור
          <input
            dir="ltr"
            value={b.href}
            onChange={(e) => change({ ...b, href: e.target.value })}
          />
        </label>
      </>
    );
  return (
    <>
      <MediaUpload
        use={b.type}
        activity={activity}
        apply={(src, asset) =>
          change(
            b.type === "image"
              ? {
                  ...b,
                  src,
                  alt: asset?.meta.alt || b.alt,
                  caption: asset?.meta.caption || b.caption,
                }
              : { ...b, src, title: b.title || asset?.meta.title || "" },
          )
        }
      />
      <label>
        {b.type === "image" ? "כתובת התמונה" : "קישור ל־YouTube, ל־Vimeo או לקובץ וידאו"}
        <input dir="ltr" value={b.src} onChange={(e) => change({ ...b, src: e.target.value })} />
      </label>
      {b.type === "video" && (
        <>
          <RatioField value={b.ratio ?? "auto"} change={(ratio) => change({ ...b, ratio })} />
          <PlayerCheck src={b.src} ratio={b.ratio ?? "auto"} />
        </>
      )}
      <label>
        גודל התצוגה
        <select
          value={b.size}
          onChange={(e) => change({ ...b, size: e.target.value as typeof b.size })}
        >
          {Object.entries(mediaSizes).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {b.type === "image" ? (
        <>
          <label>
            טקסט חלופי לתמונה
            <input value={b.alt} onChange={(e) => change({ ...b, alt: e.target.value })} />
          </label>
          <RichTextField
            label="כיתוב מתחת לתמונה"
            value={b.caption}
            formats={formats}
            change={(value, runs) => change({ ...b, caption: value }, runs)}
          />
        </>
      ) : (
        <>
          <label>
            כותרת הסרטון
            <input value={b.title} onChange={(e) => change({ ...b, title: e.target.value })} />
          </label>
          <RichTextField
            label="תמליל הסרטון"
            value={b.transcript}
            formats={formats}
            change={(value, runs) => change({ ...b, transcript: value }, runs)}
          />
        </>
      )}
    </>
  );
}

export function RatioField({ value, change }: { value: string; change: (r: Ratio) => void }) {
  return (
    <label>
      יחס התצוגה של הסרטון
      <select value={value} onChange={(e) => change(e.target.value as Ratio)}>
        {ratios.map((k) => (
          <option key={k} value={k}>
            {ratioNames[k]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PlayerCheck({ src, ratio }: { src: string; ratio: string }) {
  const provider = embedVideo(src);
  if (!provider)
    return /^(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be|vimeo\.com)\//i.test(
      src,
    ) ? (
      <small role="alert">
        הקישור לא זוהה. העתיקו את כתובת השיתוף המלאה של הסרטון שמתחילה ב־https.
      </small>
    ) : null;
  return (
    <details>
      <summary>בדיקת הסרטון ב־{provider.provider}</summary>
      <iframe
        src={provider.url}
        title={"נגן " + provider.provider}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        style={{ width: "100%", border: 0, aspectRatio: resolvedRatio(src, ratio) }}
      />
      <small>אם הסרטון לא מתנגן, בדקו שהבעלים מאפשרים הצגה באתר הזה.</small>
    </details>
  );
}
