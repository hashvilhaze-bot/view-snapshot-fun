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
        {b.type === "image" ? "כתובת התמונה" : "קישור ישיר לקובץ וידאו"}
        <input dir="ltr" value={b.src} onChange={(e) => change({ ...b, src: e.target.value })} />
      </label>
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
