import { useRef, useState, useLayoutEffect } from "react";
import { Bold, Italic, Underline, Link as LinkIcon } from "lucide-react";
import { safeAddress } from "@/lib/safe-address";
import { spanColor, storedRuns, textOf, type RichSpan } from "@/lib/inline-text";
import { MediaUpload } from "./media-upload";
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
    if (n.tagName === "U" || n.style.textDecorationLine.includes("underline"))
      next.underline = true;
    if (n.style.fontStyle === "italic") next.italic = true;
    if (/bold|^[6-9]00$/.test(n.style.fontWeight)) next.bold = true;
    const css = n.getAttribute("color") || n.style.color;
    const rgb = css?.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    const color = rgb
      ? "#" +
        rgb
          .slice(1)
          .map((c) => Number(c).toString(16).padStart(2, "0"))
          .join("")
      : css;
    if (color && /^#[0-9a-f]{6}$/i.test(color)) next.color = color;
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
  return result.flatMap((s) =>
    (s.text.match(/[\s\S]{1,5000}/g) ?? []).map((text) => ({ ...s, text })),
  );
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
    if (s.underline) wrap("u");
    if (s.href) wrap("a").setAttribute("href", s.href);
    if (s.color || s.size) {
      const el = wrap("span");
      if (s.color) el.style.color = spanColor(s.color) ?? "";
      if (s.size) el.dataset["size"] = s.size;
    }
    frag.append(node);
  }
  return frag;
}
export function RichTextField({
  label,
  value,
  formats,
  change,
  anchor,
}: {
  label: string;
  value: string;
  formats?: RichSpan[] | null | undefined;
  change: (text: string, runs: RichSpan[]) => void;
  anchor?: string | undefined;
}) {
  return (
    <div data-preview-anchor={anchor}>
      <ParagraphEditor
        label={label}
        runs={storedRuns(value, formats) ?? [{ text: value }]}
        change={(runs) => change(textOf(runs), runs)}
      />
    </div>
  );
}
export function ParagraphEditor({
  runs,
  label,
  change,
  activity,
  sizes = false,
}: {
  runs: RichSpan[];
  label: string;
  change: (runs: RichSpan[]) => void;
  activity?: ((delta: number) => void) | undefined;
  sizes?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null),
    range = useRef<Range | null>(null),
    last = useRef(""),
    [link, setLink] = useState(""),
    [showLink, toggle] = useState(false);
  const key = JSON.stringify(runs);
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
    change(value);
    remember();
  }
  function remember() {
    const s = getSelection();
    if (s?.rangeCount && el.current?.contains(s.anchorNode) && el.current.contains(s.focusNode))
      range.current = s.getRangeAt(0).cloneRange();
  }
  function format(cmd: string, value?: string) {
    const target = el.current;
    if (!target || target.closest("fieldset:disabled")) return;
    target.focus();
    const s = getSelection();
    if (range.current && s && target.contains(range.current.commonAncestorContainer)) {
      s.removeAllRanges();
      s.addRange(range.current);
    }
    if (cmd === "size") {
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
    } else {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand(cmd, false, value);
    }
    save();
  }
  return (
    <div className="ve-rich paragraph-editor">
      <span className="paragraph-label">{label}</span>
      <div className="ve-rich-tools" role="group" aria-label={"עיצוב " + label}>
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
          aria-expanded={showLink}
          onClick={() => {
            setLink(
              range.current?.startContainer.parentElement?.closest("a")?.getAttribute("href") ?? "",
            );
            toggle(!showLink);
          }}
        >
          <LinkIcon size={16} />
        </button>
        <button
          type="button"
          title="קו תחתון"
          aria-label="קו תחתון"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => format("underline")}
        >
          <Underline size={16} />
        </button>
        {sizes && (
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
        )}
        <select
          aria-label="צבע הטקסט המסומן"
          value=""
          onChange={(e) => format("foreColor", spanColor(e.target.value))}
        >
          <option value="">צבע</option>
          <option value="ink">דיו</option>
          <option value="accent">חמרה</option>
          <option value="muted">אפור</option>
        </select>
        <input
          type="color"
          aria-label="צבע מותאם לטקסט המסומן"
          title="צבע מותאם"
          defaultValue="#1c3446"
          onChange={(e) => format("foreColor", e.target.value)}
        />
      </div>
      {showLink && (
        <div className="paragraph-link">
          <input
            aria-label="כתובת הקישור בטקסט"
            dir="ltr"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
          {activity && <MediaUpload use="file" activity={activity} apply={(url) => setLink(url)} />}
          <button
            type="button"
            disabled={!safeAddress(link)}
            onClick={() => {
              format("createLink", link);
              toggle(false);
            }}
          >
            החלת קישור
          </button>
          <button
            type="button"
            onClick={() => {
              format("unlink");
              toggle(false);
            }}
          >
            הסרת קישור
          </button>
        </div>
      )}
      <div
        ref={el}
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        onBeforeInput={(e) => {
          if (e.currentTarget.closest("fieldset:disabled")) e.preventDefault();
        }}
        onInput={save}
        onKeyUp={remember}
        onMouseUp={remember}
        onBlur={remember}
        onDrop={(e) => e.preventDefault()}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
      />
    </div>
  );
}
