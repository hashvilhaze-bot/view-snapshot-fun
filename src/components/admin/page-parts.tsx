import { RichTextField } from "./paragraph-editor";
import { useEffect, useRef, useState } from "react";
import { RelatedPicker } from "./related-picker";
import { mediaSizes } from "@/lib/editorial-blocks";
import { GripVertical, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import type { Kind, LibraryDoc } from "@/lib/library";
import { blankMeta, type MediaAsset } from "@/lib/media-catalog";
import {
  defaultForm,
  normalizeForm,
  formField,
  type Presentation,
  type Inventory,
  type Picture,
  type FormSettings,
} from "@/lib/page-presentation";
import { designRequest } from "./visual-session";
import { MediaUpload } from "./media-upload";
import { interfaceLabels } from "@/lib/form-labels";
const empty: Inventory = { cover: null, gallery: [], faq: [] };
const blankPicture = (): Picture => ({
  ...blankMeta(),
  id: crypto.randomUUID(),
  src: "",
  licenseUrl: "",
});
function Text({
  label,
  value,
  change,
  long = false,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  long?: boolean;
}) {
  return (
    <label>
      {label}
      {long ? (
        <textarea value={value} rows={2} onChange={(e) => change(e.target.value)} />
      ) : (
        <input value={value} onChange={(e) => change(e.target.value)} />
      )}
    </label>
  );
}
function Photo({
  p,
  change,
  activity,
}: {
  p: Picture;
  change: (p: Picture) => void;
  activity: (d: number) => void;
}) {
  const replace = (src: string, a?: MediaAsset) =>
    change({ ...blankPicture(), ...a?.meta, ...(p.size ? { size: p.size } : {}), id: p.id, src });
  return (
    <div className="cms-picture">
      {p.src && <img loading="lazy" src={p.src} alt={p.alt} />}
      <MediaUpload use="image" apply={replace} activity={activity} />
      <label>
        גודל התמונה
        <select
          value={p.size ?? ""}
          onChange={(e) => change({ ...p, size: (e.target.value || undefined) as Picture["size"] })}
        >
          <option value="">לפי העיצוב של העמוד</option>
          {Object.entries(mediaSizes).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <Text label="כותרת התמונה" value={p.title} change={(title) => change({ ...p, title })} />
      <Text
        label="טקסט חלופי (ALT)"
        value={p.alt}
        change={(alt) => change({ ...p, alt, decorative: false })}
      />
      {p.src && !p.decorative && !p.alt.trim() && (
        <small>כדאי לתאר מה רואים בתמונה כדי שגם מי שנעזר בקורא מסך יקבל את המידע.</small>
      )}
      <label className="ops-check">
        <input
          type="checkbox"
          checked={p.decorative}
          onChange={(e) =>
            change({ ...p, decorative: e.target.checked, alt: e.target.checked ? "" : p.alt })
          }
        />
        תמונה לקישוט
      </label>
      <details>
        <summary>כיתוב, תיאור וקרדיט</summary>
        <RichTextField
          label="כיתוב באתר"
          value={p.caption}
          formats={p.captionRich}
          change={(caption, captionRich) => change({ ...p, caption, captionRich })}
        />
        {(["description", "credit", "source", "license", "licenseUrl", "src"] as const).map(
          (k, i) => (
            <Text
              key={k}
              label={
                ["תיאור", "צלם או יוצרת", "מקור", "שם הרישיון", "קישור לרישיון", "כתובת הקובץ"][i]!
              }
              value={p[k]}
              change={(v) => change({ ...p, [k]: v })}
            />
          ),
        )}
      </details>
    </div>
  );
}
function Rows<T>({
  items,
  keyOf,
  title,
  draw,
  change,
  remove,
  add,
  label,
}: {
  items: T[];
  keyOf: (a: T) => string;
  title: (a: T, i: number) => string;
  draw: (a: T, update: (n: T) => void) => React.ReactNode;
  change: (a: T[]) => void;
  remove?: (a: T) => boolean;
  add: () => T;
  label: string;
}) {
  const drag = useRef<number | null>(null);
  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    next.splice(to, 0, next.splice(from, 1)[0]!);
    change(next);
  }
  return (
    <div className="cms-rows">
      {items.map((a, i) => (
        <div
          key={keyOf(a)}
          className="cms-row"
          onDragOver={(e) => {
            if (drag.current !== null) e.preventDefault();
          }}
          onDrop={(e) => {
            if (drag.current === null) return;
            e.preventDefault();
            move(drag.current, i);
            drag.current = null;
          }}
        >
          <details>
            <summary>{title(a, i)}</summary>
            {draw(a, (n) => change(items.map((v, j) => (i === j ? n : v))))}
          </details>
          <div className="cms-row-tools">
            <button
              type="button"
              draggable
              onDragStart={(e) => {
                drag.current = i;
                e.dataTransfer.setData("text/plain", String(i));
              }}
              onDragEnd={() => (drag.current = null)}
              title="גרירה לשינוי הסדר"
              aria-label="גרירה לשינוי הסדר"
            >
              <GripVertical size={15} />
            </button>
            <button
              type="button"
              aria-label="הזזה למעלה"
              disabled={!i}
              onClick={() => move(i, i - 1)}
            >
              <ArrowUp size={15} />
            </button>
            <button
              type="button"
              aria-label="הזזה למטה"
              disabled={i === items.length - 1}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown size={15} />
            </button>
            {(!remove || remove(a)) && (
              <button
                type="button"
                aria-label="הסרה מהרשימה"
                onClick={() => change(items.filter((_, j) => j !== i))}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        </div>
      ))}
      <button type="button" onClick={() => change([...items, add()])}>
        {label}
      </button>
    </div>
  );
}
export function PageParts({
  doc,
  kind,
  id,
  change,
  activity,
  section,
  group,
}: {
  doc: LibraryDoc;
  kind: Kind;
  id: string | null;
  change: (s: Presentation) => void;
  activity: (d: number) => void;
  section?: string | undefined;
  group?: "media" | "interaction" | undefined;
}) {
  const [inventory, received] = useState(empty),
    [loadState, setLoad] = useState<"loading" | "done" | "error">("loading"),
    [retry, reload] = useState(0);
  const initial = useRef(doc);
  initial.current = doc;
  useEffect(() => {
    const c = new AbortController();
    if (!id) {
      received(empty);
      setLoad("done");
      return;
    }
    setLoad("loading");
    designRequest<Inventory>(
      "site-doc",
      { id, kind, doc: initial.current, inventory: true },
      c.signal,
    )
      .then((v) => {
        if (!c.signal.aborted) {
          received(v);
          setLoad("done");
        }
      })
      .catch(() => {
        if (!c.signal.aborted) setLoad("error");
      });
    return () => c.abort();
  }, [id, kind, retry]);
  const s = doc.presentation ?? {},
    patch = (v: Presentation) => change({ ...s, ...v });
  const photo = s.cover === undefined ? inventory.cover : s.cover,
    gallery = s.gallery ?? inventory.gallery,
    faq = s.faq ?? inventory.faq;
  const form = normalizeForm(
      s.form ?? defaultForm(doc.path === "/contact" || doc.path === "/", doc.path === "/"),
    ),
    formChange = (v: Partial<FormSettings>) => patch({ form: { ...form, ...v } });
  const builtIns = interfaceLabels(doc.path),
    texts = s.interfaceText ?? {};
  const fold = (key: string, title: string, body: React.ReactNode) =>
    group &&
    (["cover", "gallery", "related"].includes(key) ? "media" : "interaction") !== group ? null : (
      <details className="ops-panel cms-fold" {...(section === key ? { open: true } : {})}>
        <summary>{title}</summary>
        {body}
      </details>
    );
  const loading = loadState !== "done";
  return (
    <div className="cms-parts">
      {fold(
        "related",
        "תכנים קשורים",
        <RelatedPicker
          path={doc.path}
          sourceId={id}
          value={s.related}
          change={(related) => patch({ related })}
        />,
      )}
      {loading && (
        <small role="status">
          {loadState === "loading" ? (
            "טוען את המדיה והשאלות מהעמוד…"
          ) : (
            <button type="button" onClick={() => reload((n) => n + 1)}>
              טעינת פרטי העמוד מחדש
            </button>
          )}
        </small>
      )}
      {fold(
        "cover",
        "תמונה ראשית",
        <fieldset disabled={loading}>
          <Photo
            p={photo ?? blankPicture()}
            activity={activity}
            change={(cover) => patch({ cover })}
          />
          {photo && (
            <button type="button" onClick={() => patch({ cover: null })}>
              הסרת התמונה הראשית
            </button>
          )}
        </fieldset>,
      )}
      {fold(
        "gallery",
        "גלריית תמונות (" + gallery.length + ")",
        <fieldset disabled={loading}>
          <Rows
            items={gallery}
            keyOf={(p) => p.id}
            title={(p, i) => p.title || p.alt || "תמונה " + (i + 1)}
            draw={(p, next) => <Photo p={p} change={next} activity={activity} />}
            change={(gallery) => patch({ gallery })}
            add={blankPicture}
            label="הוספת תמונה לגלריה"
          />
        </fieldset>,
      )}
      {fold(
        "faq",
        "שאלות ותשובות (" + faq.length + ")",
        <fieldset disabled={loading}>
          <Rows
            items={faq}
            keyOf={(q) => q.id}
            title={(q, i) => q.question || "שאלה " + (i + 1)}
            draw={(q, next) => (
              <>
                <Text
                  label="שאלה"
                  value={q.question}
                  change={(question) => next({ ...q, question })}
                />
                <RichTextField
                  label="תשובה"
                  value={q.answer}
                  formats={q.answerRich}
                  change={(answer, answerRich) => next({ ...q, answer, answerRich })}
                />
              </>
            )}
            change={(faq) => patch({ faq })}
            add={() => ({ id: crypto.randomUUID(), question: "", answer: "" })}
            label="הוספת שאלה"
          />
        </fieldset>,
      )}
      {fold(
        "form",
        "טפסים ושדות",
        <>
          <label className="ops-check">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => formChange({ enabled: e.target.checked })}
            />
            {doc.path === "/contact" || doc.path === "/"
              ? "הצגת טופס הפנייה"
              : "הוספת טופס פנייה לעמוד"}
          </label>
          {form.enabled && (
            <>
              <Text
                label="כותרת הטופס"
                value={form.title}
                change={(title) => formChange({ title })}
              />
              <Text
                label="כפתור שליחה"
                value={form.submit}
                change={(submit) => formChange({ submit })}
              />
              <Text
                label="הודעת הצלחה כשנבחרה הצגה בתוך העמוד"
                value={form.success}
                change={(success) => formChange({ success })}
              />
              <Rows
                items={form.fields}
                keyOf={(f) => f.key}
                title={(f) => f.label || "שדה חדש"}
                change={(fields) => formChange({ fields })}
                remove={(f) => !["name", "phone", "email", "note"].includes(f.key)}
                add={() =>
                  formField.parse({
                    key: "extra-" + crypto.randomUUID(),
                    label: "שדה חדש",
                    type: "text",
                  })
                }
                label="הוספת שדה לטופס"
                draw={(f, next) => (
                  <>
                    {f.key === "email" ? (
                      <strong>מייל (חובה)</strong>
                    ) : (
                      <Text
                        label="שם השדה"
                        value={f.label}
                        change={(label) => next({ ...f, label })}
                      />
                    )}
                    <Text
                      label="טקסט מנחה בשדה"
                      value={f.placeholder}
                      change={(placeholder) => next({ ...f, placeholder })}
                    />
                    {f.key.startsWith("extra-") && (
                      <label>
                        סוג שדה
                        <select
                          value={f.type}
                          onChange={(e) => next({ ...f, type: e.target.value as typeof f.type })}
                        >
                          {Object.entries({
                            text: "טקסט",
                            textarea: "טקסט ארוך",
                            select: "בחירה מרשימה",
                            email: "מייל",
                            tel: "טלפון",
                          }).map(([v, l]) => (
                            <option key={v} value={v}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {f.type === "select" && (
                      <Text
                        label="אפשרויות, אחת בכל שורה"
                        long
                        value={f.options.join("\n")}
                        change={(v) => next({ ...f, options: v.split("\n") })}
                      />
                    )}
                    <label className="ops-check">
                      <input
                        type="checkbox"
                        disabled={["name", "phone", "email", "note"].includes(f.key)}
                        checked={f.required}
                        onChange={(e) => next({ ...f, required: e.target.checked })}
                      />
                      שדה חובה
                    </label>
                  </>
                )}
              />
            </>
          )}
          {Object.entries(builtIns).map(([key, v]) => (
            <Text
              key={key}
              label={v}
              value={texts[key] ?? v}
              change={(t) => patch({ interfaceText: { ...texts, [key]: t } })}
            />
          ))}
        </>,
      )}
    </div>
  );
}
