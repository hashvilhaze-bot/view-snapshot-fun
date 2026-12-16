import { PlayerCheck, RatioField } from "./block-fields";
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  choices,
  designProps,
  devices,
  states,
  palette,
  safeAddress,
  validStyle,
  type Prop,
  type VisualPatch,
  type VisualOp,
} from "@/lib/visual-rules";
import type { PickNode } from "@/lib/visual-scene";
import { ParagraphEditor } from "./paragraph-editor";
import { MediaUpload } from "./media-upload";
const deviceNames = { desktop: "מחשב", tablet: "טאבלט", mobile: "נייד" },
  stateNames = { base: "רגיל", hover: "ריחוף", before: "לפני", after: "אחרי" };
function Address({
  name,
  value,
  media,
  onApply,
}: {
  name: string;
  value: string;
  media?: boolean;
  onApply: (v: string) => void;
}) {
  const [edited, set] = useState(value);
  return (
    <label>
      {name}
      <input
        dir="ltr"
        value={edited}
        onChange={(e) => set(e.target.value)}
        onBlur={() => {
          if (edited !== value && safeAddress(edited, media)) onApply(edited);
        }}
      />
      {edited !== value && !safeAddress(edited, media) && (
        <small>הזינו כתובת HTTPS או נתיב בתוך האתר.</small>
      )}
    </label>
  );
}
export function ElementPanel({
  node,
  scope,
  ops,
  device,
  patch,
  images,
  activity,
  content,
}: {
  node: PickNode;
  scope: string;
  ops: VisualOp[];
  device: number;
  patch: (p: VisualPatch) => void;
  images: { src: string; alt: string }[];
  activity: (delta: number) => void;
  content: () => void;
}) {
  const [state, setState] = useState<(typeof states)[number]>("base"),
    [prop, setProp] = useState<Prop>("color");
  const activeDevice = devices[device === 390 ? 2 : device === 1024 ? 1 : 0]!,
    target = node.addresses[scope];
  const last = (prop: Prop, state: (typeof states)[number]) => {
    const latest = ops
      .slice()
      .reverse()
      .find(
        (o) =>
          o.op === "edit" &&
          o.target === target &&
          o.patch.field === "style" &&
          o.patch.value.prop === prop &&
          o.patch.value.state === state &&
          o.patch.value.device === activeDevice,
      );
    return latest?.op === "edit" && latest.patch.field === "style" ? latest.patch.value.value : "";
  };
  const value = last(prop, state);
  const quick = (prop: Prop, value: string) =>
    patch({ field: "style", value: { device: activeDevice, state: "base", prop, value } });
  const textScope = !scope.startsWith("card:") && !scope.startsWith("template:");
  const style = (value: string) =>
    patch({ field: "style", value: { device: activeDevice, state, prop, value } });
  return (
    <div className="ve-fields">
      <h3>{node.name}</h3>
      {textScope && ["input", "textarea"].includes(node.tag) && (
        <label>
          טקסט מנחה בשדה
          <input
            value={node.attributes["placeholder"] ?? ""}
            onChange={(e) => patch({ field: "placeholder", value: e.target.value })}
          />
        </label>
      )}
      {textScope && ["label", "button", "option"].includes(node.tag) && (
        <label>
          תווית הרכיב
          <input
            defaultValue={node.value}
            key={node.id}
            onBlur={(e) => {
              if (e.target.value !== node.value)
                patch({ field: "labelText", value: e.target.value });
            }}
          />
        </label>
      )}
      {textScope && node.canText && (
        <ParagraphEditor
          key={node.id}
          label="עריכת טקסט"
          runs={node.rich ?? [{ text: node.value }]}
          change={(value) => patch({ field: "rich", value })}
          activity={activity}
          sizes
        />
      )}
      {(node.binding || node.tag === "h1") && (
        <button className="ve-link" onClick={content}>
          עריכת שדה התוכן של הפריט
        </button>
      )}
      {textScope && node.tag === "a" && (
        <>
          {!node.attributes["data-site-key"] && (
            <MediaUpload
              key={node.id + scope}
              use="file"
              activity={activity}
              apply={(value) => patch({ field: "href", value })}
            />
          )}
          <Address
            key={node.id + node.attributes["href"]}
            name="כתובת הקישור"
            value={node.attributes["href"] ?? ""}
            onApply={(value) => patch({ field: "href", value })}
          />
          <label className="ve-check">
            <input
              type="checkbox"
              checked={node.attributes["target"] === "_blank"}
              onChange={(e) => patch({ field: "blank", value: e.target.checked })}
            />
            פתיחה בלשונית חדשה
          </label>
        </>
      )}
      {textScope && ["img", "video"].includes(node.tag) && (
        <>
          <MediaUpload
            key={node.id + scope}
            use={node.tag === "img" ? "image" : "video"}
            activity={activity}
            apply={(value, a) =>
              patch(
                a && node.tag === "img"
                  ? { field: "image", value: { ...a.meta, src: value } }
                  : { field: "src", value },
              )
            }
          />
          <Address
            key={node.id + node.attributes["src"]}
            media
            name={
              node.tag === "video" ? "קישור ל־YouTube, ל־Vimeo או לקובץ וידאו" : "כתובת קובץ המדיה"
            }
            value={node.attributes["src"] ?? ""}
            onApply={(value) => patch({ field: "src", value })}
          />
          {node.tag === "video" && (
            <>
              <RatioField
                value={node.attributes["data-ratio"] || "auto"}
                change={(value) => patch({ field: "ratio", value })}
              />
              <PlayerCheck
                src={node.attributes["src"] ?? ""}
                ratio={node.attributes["data-ratio"] ?? "auto"}
              />
            </>
          )}
          {node.tag === "video" && (
            <details>
              <summary>תמונת כיסוי לסרטון</summary>
              <MediaUpload
                key={node.id + "poster" + scope}
                use="image"
                activity={activity}
                apply={(value) => patch({ field: "poster", value })}
              />
              <Address
                key={node.id + node.attributes["poster"]}
                name="כתובת תמונת הכיסוי"
                media
                value={node.attributes["poster"] ?? ""}
                onApply={(value) => patch({ field: "poster", value })}
              />
            </details>
          )}
          {node.tag === "img" && (
            <>
              <label>
                טקסט חלופי
                <input
                  value={node.attributes["alt"] ?? ""}
                  onChange={(e) => patch({ field: "alt", value: e.target.value })}
                />
              </label>
              <details>
                <summary>תמונות מהעמוד</summary>
                <div className="ve-images">
                  {images.map((i) => (
                    <button
                      key={i.src}
                      title={i.alt || "בחירת תמונה"}
                      onClick={() => patch({ field: "src", value: i.src })}
                    >
                      <img src={i.src} alt={i.alt} loading="lazy" />
                    </button>
                  ))}
                </div>
              </details>
            </>
          )}
        </>
      )}
      <h4>גודל ויישור ב{deviceNames[activeDevice]}</h4>
      <div className="ve-quick">
        {(["marginInline", "textAlign"] as const).map((p) => (
          <div
            key={p}
            role="group"
            aria-label={p === "marginInline" ? "מיקום הרכיב" : "יישור הטקסט"}
          >
            <strong>{p === "marginInline" ? "מיקום הרכיב" : "יישור הטקסט"}</strong>
            <div className="ve-filters">
              {["ימין", "מרכז", "שמאל", "איפוס"].map((t, i) => {
                const v = (
                  p === "marginInline"
                    ? ["0 auto", "auto", "auto 0", ""]
                    : ["start", "center", "end", ""]
                )[i]!;
                return (
                  <button
                    type="button"
                    key={t}
                    aria-pressed={last(p, "base") === v}
                    onClick={() => quick(p, v)}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="ve-quick-grid">
          {(
            [
              "width",
              "maxWidth",
              "marginBlock",
              "padding",
              "gap",
              "fontSize",
              "order",
              "minHeight",
            ] as const
          ).map((p) => (
            <label key={p}>
              {designProps[p]}
              <input
                key={[scope, node.id, activeDevice, last(p, "base")].join(".")}
                dir="ltr"
                defaultValue={last(p, "base")}
                placeholder={
                  p === "width" ? "80%" : p === "order" ? "1" : p === "fontSize" ? "1.2rem" : "2vw"
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onChange={(e) => {
                  e.target.setCustomValidity("");
                }}
                onBlur={(e) => {
                  const el = e.currentTarget;
                  let v = el.value.trim();
                  if (p !== "order" && /^\d+(?:\.\d+)?$/.test(v))
                    v += p === "width" || p === "maxWidth" ? "%" : "vw";
                  if (!validStyle(p, v)) {
                    el.setCustomValidity("בדקו את המידה והיחידות");
                    el.reportValidity();
                    return;
                  }
                  if (v !== last(p, "base")) quick(p, v);
                }}
              />
            </label>
          ))}
        </div>
        <small>
          כדי למרכז רכיב צר יותר מהעמוד, הגדירו רוחב כמו 70% ובחרו מרכז. אפשר להזין מידות ב־vw, ב־px
          או ב־rem. רוקנו שדה לאיפוס.
        </small>
      </div>
      <h4>עיצוב מתקדם ב{deviceNames[activeDevice]}</h4>
      <div className="ve-row">
        <label>
          מצב
          <select
            aria-label="מצב"
            value={state}
            onChange={(e) => setState(e.target.value as typeof state)}
          >
            {states.map((k) => (
              <option key={k} value={k}>
                {stateNames[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          מאפיין
          <select
            aria-label="מאפיין"
            value={prop}
            onChange={(e) => setProp(e.target.value as Prop)}
          >
            {Object.entries(designProps).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <StyleValue
        key={[node.id, scope, activeDevice, state, prop, value].join("/")}
        prop={prop}
        value={value}
        apply={style}
      />
      <div className="ve-inherit">
        <small>{value ? "ערך מותאם" : "בירושה מעיצוב האתר"}</small>
        {value && (
          <button title="איפוס לירושה" onClick={() => style("")}>
            <RotateCcw size={14} /> איפוס
          </button>
        )}
      </div>
    </div>
  );
}
const styleLabels: Record<string, string> = {
  inherit: "בירושה",
  '"Pompei Block FS"': "פומפיי בלוק",
  "system-ui": "גופן המערכת",
  start: "התחלה",
  end: "סוף",
  center: "מרכז",
  stretch: "מתיחה",
  block: "בלוק",
  flex: "פריסה גמישה",
  grid: "רשת",
  none: "ללא",
  row: "שורה",
  column: "עמודה",
  "row-reverse": "שורה הפוכה",
  "space-between": "מרווח בין הפריטים",
  solid: "רציף",
  dashed: "מקווקו",
  dotted: "מנוקד",
  cover: "מילוי",
  contain: "התאמה מלאה",
  top: "למעלה",
  bottom: "למטה",
  left: "שמאל",
  right: "ימין",
  "0 4px 16px #18334722": "צל עדין",
  "0 8px 32px #18334733": "צל עמוק",
};
function StyleValue({
  prop,
  value,
  apply,
}: {
  prop: Prop;
  value: string;
  apply: (v: string) => void;
}) {
  const [v, set] = useState(value);
  const opts = choices[prop];
  const color = ["color", "backgroundColor", "borderColor"].includes(prop);
  return (
    <div>
      {color && (
        <div className="ve-swatches">
          {palette.map((c) => (
            <button key={c} aria-label={c} style={{ background: c }} onClick={() => apply(c)} />
          ))}
        </div>
      )}
      {opts ? (
        <label>
          ערך
          <select value={value} onChange={(e) => apply(e.target.value)}>
            <option value="">בירושה</option>
            {opts.map((x) => (
              <option key={x} value={x}>
                {styleLabels[x] ?? x}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label>
          ערך
          <input
            dir="ltr"
            value={v}
            placeholder={color ? "#1c3446" : prop === "opacity" ? "0.8" : "2vw"}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={() => {
              if (validStyle(prop, v) && v !== value) apply(v);
            }}
          />
          {!validStyle(prop, v) && <small>בדקו את הערך ואת יחידת המידה.</small>}
        </label>
      )}
    </div>
  );
}
