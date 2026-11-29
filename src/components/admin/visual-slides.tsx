import { useState } from "react";
import { MediaUpload } from "./media-upload";
import { ArrowUp, ArrowDown, Plus, Trash2 } from "lucide-react";
import { safeAddress, type VisualSlide } from "@/lib/visual-rules";
export function SlideControls({
  slides,
  activity,
  save,
}: {
  slides: VisualSlide[];
  activity: (delta: number) => void;
  save: (slides: VisualSlide[]) => void;
}) {
  const [index, select] = useState(0),
    i = Math.min(index, slides.length - 1),
    s = slides[i];
  if (!s) return null;
  function change(partial: Partial<VisualSlide>) {
    save(slides.map((old, k) => (i === k ? { ...old, ...partial } : old)));
  }
  function move(dir: number) {
    const next = [...slides];
    next.splice(i, 1);
    next.splice(i + dir, 0, s!);
    select(i + dir);
    save(next);
  }
  return (
    <details className="ve-structure">
      <summary>תמונות מתחלפות בהירו</summary>
      <div className="ve-images">
        {slides.map((s, n) => (
          <button
            key={n}
            aria-label={"צילום " + (n + 1)}
            aria-pressed={n === i}
            onClick={() => select(n)}
          >
            <img src={s.src} alt={s.alt} />
          </button>
        ))}
      </div>
      <div key={i}>
        <MediaUpload
          use="image"
          activity={activity}
          apply={(src, a) =>
            change(
              a
                ? {
                    src,
                    alt: a.meta.decorative ? "" : a.meta.alt,
                    title: a.meta.title,
                    description: a.meta.description,
                    name: a.meta.title || s.name,
                  }
                : { src },
            )
          }
        />
        <label>
          שם הצילום
          <input
            defaultValue={s.name}
            onBlur={(e) => {
              if (e.target.value.trim()) change({ name: e.target.value.trim() });
            }}
          />
        </label>
        <label>
          טקסט חלופי לצילום
          <input
            defaultValue={s.alt}
            onBlur={(e) => {
              if (e.target.value.trim()) change({ alt: e.target.value.trim() });
            }}
          />
        </label>
        <label>
          קובץ צילום
          <input
            dir="ltr"
            key={s.src}
            defaultValue={s.src}
            onBlur={(e) => {
              if (safeAddress(e.target.value, true)) change({ src: e.target.value });
            }}
          />
        </label>
        <label>
          מוקד התמונה
          <select
            value={s.position}
            onChange={(e) => change({ position: e.target.value as VisualSlide["position"] })}
          >
            {Object.entries({
              village: "חיתוך הכפר המקורי",
              lake: "חיתוך האגם המקורי",
              mountain: "חיתוך ההר המקורי",
              center: "מרכז",
              top: "למעלה",
              bottom: "למטה",
              left: "שמאל",
              right: "ימין",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="ve-tool-group">
        <button disabled={!i} onClick={() => move(-1)}>
          <ArrowUp size={14} />
          הקדמה
        </button>
        <button disabled={i === slides.length - 1} onClick={() => move(1)}>
          <ArrowDown size={14} />
          דחייה
        </button>
        <button
          disabled={slides.length === 1}
          onClick={() => save(slides.filter((_, k) => k !== i))}
        >
          <Trash2 size={14} />
          הסרה
        </button>
        <button
          disabled={slides.length >= 8}
          onClick={() => {
            save([...slides, { ...s, name: "צילום נוסף" }]);
            select(slides.length);
          }}
        >
          <Plus size={14} />
          הוספת צילום
        </button>
      </div>
    </details>
  );
}
