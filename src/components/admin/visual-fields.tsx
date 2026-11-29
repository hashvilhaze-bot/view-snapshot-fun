import { useRef, useState, useLayoutEffect } from "react";
import { Bold, Italic, Link as LinkIcon, RotateCcw } from "lucide-react";
import {
  choices,
  designProps,
  devices,
  states,
  palette,
  safeAddress,
  validStyle,
  type Prop,
  type RichSpan,
  type VisualPatch,
  type VisualOp,
} from "@/lib/visual-rules";
import type { PickNode } from "@/lib/visual-scene";
import { MediaUpload } from "./media-upload";
const deviceNames = { desktop: "מחשב", tablet: "טאבלט", mobile: "נייד" },
  stateNames = { base: "רגיל", hover: "ריחוף", before: "לפני", after: "אחרי" };
function parseText(root: HTMLElement): RichSpan[] {
  const result: RichSpan[] = [];
  function walk(n: Node, format: Omit<RichSpan, "text">) {
    if (n.nodeType === 3) {
      if (n.textContent) result.push({ ...format, text: n.textContent });
      return;
    }
    if (!(n instanceof HTMLElement)) return;
    const next = { ...format };
    if (["STRONG", "B"].includes(n.tagName)) next.bold = true;
    if (["EM", "I"].includes(n.tagName)) next.italic = true;
    if (n.tagName === "A" && safeAddress(n.getAttribute("href") || ""))
      next.href = n.getAttribute("href")!;
    if (n.dataset["color"]) next.color = n.dataset["color"] as RichSpan["color"];
    if (n.dataset["size"]) next.size = n.dataset["size"] as RichSpan["size"];
    if (n.tagName === "BR") result.push({ text: "\n" });
    else {
      if (n.tagName === "DIV" && result.length) result.push({ text: "\n" });
      n.childNodes.forEach((c) => walk(c, next));
    }
  }
  root.childNodes.forEach((n) => walk(n, {}));
  return result;
}
function richDom(spans: RichSpan[]) {
  const frag = document.createDocumentFragment();
  for (const s of spans) {
    let node: Node = document.createTextNode(s.text);
    const wrap = (tag: string) => {
      const el = document.createElement(tag);
      el.append(node);
      node = el;
      return el;
    };
    if (s.bold) wrap("strong");
    if (s.italic) wrap("em");
    if (s.href) wrap("a").setAttribute("href", s.href);
    if (s.color || s.size) {
      const el = wrap("span");
      if (s.color) el.dataset["color"] = s.color;
      if (s.size) el.dataset["size"] = s.size;
    }
    frag.append(node);
  }
  return frag;
}
function RichField({
  node,
  onPatch,
  activity,
}: {
  node: PickNode;
  onPatch: (p: VisualPatch) => void;
  activity: (delta: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null),
    range = useRef<Range | null>(null),
    last = useRef(""),
    [link, setLink] = useState(""),
    [showLink, toggle] = useState(false);
  const content = node.rich ?? [{ text: node.value }],
    key = JSON.stringify(content);
  useLayoutEffect(() => {
    if (el.current && last.current !== key) {
      el.current.replaceChildren(richDom(JSON.parse(key)));
      last.current = key;
      range.current = null;
    }
  }, [key]);
  function save() {
    if (!el.current) return;
    const value = parseText(el.current);
    last.current = JSON.stringify(value);
    onPatch({ field: "rich", value });
    remember();
  }
  function remember() {
    const s = getSelection();
    if (s?.rangeCount && el.current?.contains(s.anchorNode) && el.current.contains(s.focusNode))
      range.current = s.getRangeAt(0).cloneRange();
  }
  function format(cmd: string, value?: string) {
    const target = el.current;
    if (!target) return;
    target.focus();
    const s = getSelection();
    if (range.current && s && target.contains(range.current.commonAncestorContainer)) {
      s.removeAllRanges();
      s.addRange(range.current);
    }
    if (cmd === "size" || cmd === "color") {
      if (s?.rangeCount && !s.isCollapsed) {
        const r = s.getRangeAt(0);
        const span = document.createElement("span");
        span.dataset[cmd] = value || "";
        span.append(r.extractContents());
        r.insertNode(span);
        r.selectNodeContents(span);
        s.removeAllRanges();
        s.addRange(r);
      }
    } else document.execCommand(cmd, false, value);
    save();
  }
  return (
    <div className="ve-rich">
      <span>טקסט</span>
      <div className="ve-rich-tools">
        <button
          type="button"
          title="מודגש"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format("bold")}
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          title="נטוי"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format("italic")}
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          title="קישור בטקסט"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => toggle(!showLink)}
        >
          <LinkIcon size={16} />
        </button>
        <select
          aria-label="גודל הטקסט המסומן"
          value=""
          onChange={(e) => format("size", e.target.value)}
        >
          <option value="">גודל</option>
          <option value="small">קטן</option>
          <option value="large">גדול</option>
          <option value="larger">גדול מאוד</option>
        </select>
        <select
          aria-label="צבע הטקסט המסומן"
          value=""
          onChange={(e) => format("color", e.target.value)}
        >
          <option value="">צבע</option>
          <option value="ink">דיו</option>
          <option value="accent">חמרה</option>
          <option value="muted">אפור</option>
        </select>
      </div>
      {showLink && (
        <div>
          <input
            aria-label="כתובת הקישור בטקסט"
            dir="ltr"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          <MediaUpload use="file" activity={activity} apply={(url) => setLink(url)} />
          <button
            disabled={!safeAddress(link)}
            onClick={() => {
              format("createLink", link);
              toggle(false);
            }}
          >
            החלת קישור
          </button>
        </div>
      )}
      <div
        ref={el}
        role="textbox"
        aria-label="עריכת טקסט"
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        onInput={save}
        onKeyUp={remember}
        onMouseUp={remember}
        onBlur={remember}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
      />
    </div>
  );
}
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
  const value =
    latest?.op === "edit" && latest.patch.field === "style" ? latest.patch.value.value : "";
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
        <RichField key={node.id} node={node} onPatch={patch} activity={activity} />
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
            name="כתובת קובץ המדיה"
            value={node.attributes["src"] ?? ""}
            onApply={(value) => patch({ field: "src", value })}
          />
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
      <h4>עיצוב ב{deviceNames[activeDevice]}</h4>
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
