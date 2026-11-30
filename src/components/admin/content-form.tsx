import { useState, type ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { fieldLabels, type Kind, type LibraryDoc } from "@/lib/library";
import { STAGE_LABELS } from "@/lib/treks/itineraries";
import { PUBLIC_ORIGIN } from "@/lib/public-meta";
import { elementNames, newBlock } from "@/lib/editorial-blocks";
import { BlockFields } from "./block-fields";
import { MediaUpload } from "./media-upload";

function Field({
  label,
  value,
  change,
  lines = false,
  ltr = false,
  placeholder,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  lines?: boolean;
  ltr?: boolean;
  placeholder?: string;
}) {
  const idProps = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change(e.target.value),
    dir: ltr ? "ltr" : undefined,
    placeholder,
  };
  return (
    <label>
      {label}
      {lines ? <textarea rows={3} {...idProps} /> : <input {...idProps} />}
    </label>
  );
}
function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="library-fold">
      <summary>
        {title}
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="library-fold-body">{children}</div>
    </details>
  );
}
function reorder<T>(rows: T[], index: number, by: number) {
  const result = [...rows];
  const [row] = result.splice(index, 1);
  result.splice(index + by, 0, row!);
  return result;
}
function RowActions({
  index,
  size,
  move,
  remove,
}: {
  index: number;
  size: number;
  move: (by: number) => void;
  remove: () => void;
}) {
  return (
    <div className="admin-actions row-tools">
      <button type="button" disabled={!index} onClick={() => move(-1)}>
        הזזה למעלה
      </button>
      <button type="button" disabled={index + 1 === size} onClick={() => move(1)}>
        הזזה למטה
      </button>
      <button type="button" onClick={remove}>
        הסרה מהטיוטה
      </button>
    </div>
  );
}
export function ContentFields({
  kind,
  doc,
  change,
  activity,
  chaptersOnly = false,
}: {
  activity: (n: number) => void;
  chaptersOnly?: boolean;
  kind: Kind;
  doc: LibraryDoc;
  change: (d: LibraryDoc) => void;
}) {
  const patch = (p: Partial<LibraryDoc>) => change({ ...doc, ...p });
  const [editing, setEditing] = useState(!doc.title);
  return (
    <>
      {!chaptersOnly && (
        <>
          <section className="ops-panel library-intro">
            <div className="library-panel-head">
              <h3>שם ופתיח</h3>
              <button onClick={() => setEditing(!editing)} aria-expanded={editing}>
                {editing ? "סיום העריכה" : "שינוי"}
              </button>
            </div>
            {editing ? (
              <>
                {doc.path === "/" && "titleStart" in doc.fields ? (
                  (["titleStart", "titleAccent", "titleEnd"] as const).map((key, i) => (
                    <Field
                      key={key}
                      label={["תחילת הכותרת", "מילים מודגשות בכותרת", "סוף הכותרת"][i]!}
                      value={doc.fields[key] ?? ""}
                      change={(v) => {
                        const fields = { ...doc.fields, [key]: v };
                        patch({
                          fields,
                          title: ["titleStart", "titleAccent", "titleEnd"]
                            .map((k) => fields[k])
                            .filter(Boolean)
                            .join(" "),
                        });
                      }}
                    />
                  ))
                ) : (
                  <Field label="כותרת" value={doc.title} change={(title) => patch({ title })} />
                )}
                <Field
                  label="פסקת פתיחה"
                  value={doc.summary}
                  change={(summary) => patch({ summary })}
                  lines
                />
              </>
            ) : (
              <>
                <h4>{doc.title}</h4>
                <p>{doc.summary}</p>
              </>
            )}
          </section>
          <Fold title="פרטי התוכן">
            {Object.entries(fieldLabels[kind]).map(([key, label]) => (
              <Field
                key={key}
                label={label}
                value={doc.fields[key] ?? ""}
                lines
                change={(v) => patch({ fields: { ...doc.fields, [key]: v } })}
              />
            ))}
          </Fold>
          {kind === "trek" && (
            <>
              <Fold title={"ימי המסלול (" + doc.stages.length + ")"}>
                {doc.stages.map((s, i) => {
                  const changeStage = (key: string, value: string) =>
                    patch({
                      stages: doc.stages.map((d, n) => (n === i ? { ...d, [key]: value } : d)),
                    });
                  return (
                    <Fold
                      key={s.id}
                      title={"יום " + (i + 1) + (s.start ? " · " + s.start + " ← " + s.end : "")}
                    >
                      <div className="library-pair">
                        <Field
                          label="נקודת יציאה"
                          value={s.start}
                          change={(v) => changeStage("start", v)}
                        />
                        <Field
                          label="נקודת סיום"
                          value={s.end}
                          change={(v) => changeStage("end", v)}
                        />
                      </div>
                      <label>
                        סוג היום
                        <select
                          value={s.kind}
                          onChange={(e) => changeStage("kind", e.target.value)}
                        >
                          {Object.entries(STAGE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Field
                        label="משך משוער"
                        value={s.time}
                        change={(v) => changeStage("time", v)}
                      />
                      <Field
                        label="תיאור היום"
                        value={s.story}
                        change={(v) => changeStage("story", v)}
                        lines
                      />
                      <RowActions
                        index={i}
                        size={doc.stages.length}
                        move={(by) => patch({ stages: reorder(doc.stages, i, by) })}
                        remove={() => patch({ stages: doc.stages.filter((_, n) => n !== i) })}
                      />
                    </Fold>
                  );
                })}
                <button
                  onClick={() =>
                    patch({
                      stages: [
                        ...doc.stages,
                        {
                          id: crypto.randomUUID(),
                          kind: "walk",
                          start: "",
                          end: "",
                          time: "",
                          story: "",
                        },
                      ],
                    })
                  }
                  disabled={doc.stages.length >= 65}
                >
                  <Plus size={16} /> הוספת יום
                </button>
              </Fold>
              <Fold title={"הרחבות ושילובים (" + doc.extensions.length + ")"}>
                {doc.extensions.map((x, i) => (
                  <div className="library-group" key={i}>
                    {(["title", "description", "timing", "stages"] as const).map((key, n) => (
                      <Field
                        key={key}
                        label={
                          ["שם ההרחבה", "תיאור ההרחבה", "תוספת זמן", "תחנות בדרך, אחת בכל שורה"][n]!
                        }
                        value={key === "stages" ? (x.stages ?? []).join("\n") : x[key]}
                        lines={key !== "title"}
                        change={(v) =>
                          patch({
                            extensions: doc.extensions.map((a, j) =>
                              j === i ? { ...a, [key]: key === "stages" ? v.split("\n") : v } : a,
                            ),
                          })
                        }
                      />
                    ))}
                    <RowActions
                      index={i}
                      size={doc.extensions.length}
                      move={(by) => patch({ extensions: reorder(doc.extensions, i, by) })}
                      remove={() => patch({ extensions: doc.extensions.filter((_, n) => n !== i) })}
                    />
                  </div>
                ))}
                <button
                  onClick={() =>
                    patch({
                      extensions: [...doc.extensions, { title: "", description: "", timing: "" }],
                    })
                  }
                >
                  <Plus size={16} /> הוספת הרחבה
                </button>
              </Fold>
            </>
          )}
        </>
      )}
      <Fold title={"פרקי תוכן (" + doc.sections.length + ")"}>
        {doc.sections.map((s, i) => {
          const update = (p: Partial<typeof s>) =>
            patch({ sections: doc.sections.map((a, n) => (n === i ? { ...a, ...p } : a)) });
          return (
            <Fold key={s.id} title={s.title || "פרק " + (i + 1)}>
              <Field label="כותרת הפרק" value={s.title} change={(title) => update({ title })} />
              {s.blocks.map((b, j) => (
                <div className="library-block" key={j}>
                  {typeof b === "object" && "type" in b ? (
                    <BlockFields
                      block={b}
                      activity={activity}
                      change={(v) => update({ blocks: s.blocks.map((x, n) => (n === j ? v : x)) })}
                    />
                  ) : (
                    <Field
                      label={typeof b === "string" ? "פסקה " + (j + 1) : "כותרת משנה"}
                      lines={typeof b === "string"}
                      value={typeof b === "string" ? b : b.heading}
                      change={(v) =>
                        update({
                          blocks: s.blocks.map((x, n) =>
                            n === j ? (typeof b === "string" ? v : { heading: v }) : x,
                          ),
                        })
                      }
                    />
                  )}
                  <RowActions
                    index={j}
                    size={s.blocks.length}
                    move={(by) => update({ blocks: reorder(s.blocks, j, by) })}
                    remove={() => update({ blocks: s.blocks.filter((_, n) => n !== j) })}
                  />
                </div>
              ))}
              <div className="admin-actions">
                {Object.entries(elementNames).map(([type, name]) => (
                  <button
                    type="button"
                    key={type}
                    onClick={() =>
                      update({ blocks: [...s.blocks, newBlock(type as keyof typeof elementNames)] })
                    }
                  >
                    הוספת {name}
                  </button>
                ))}
                <button onClick={() => update({ blocks: [...s.blocks, ""] })}>הוספת פסקה</button>
                <button onClick={() => update({ blocks: [...s.blocks, { heading: "" }] })}>
                  הוספת כותרת משנה
                </button>
              </div>
              <RowActions
                index={i}
                size={doc.sections.length}
                move={(by) => patch({ sections: reorder(doc.sections, i, by) })}
                remove={() => patch({ sections: doc.sections.filter((_, n) => n !== i) })}
              />
            </Fold>
          );
        })}
        <button
          onClick={() =>
            patch({
              sections: [...doc.sections, { id: crypto.randomUUID(), title: "", blocks: [""] }],
            })
          }
        >
          <Plus size={16} /> הוספת פרק
        </button>
      </Fold>
    </>
  );
}
export function SeoFields({
  activity,
  doc,
  change,
  lockedPath,
}: {
  doc: LibraryDoc;
  change: (d: LibraryDoc) => void;
  lockedPath: boolean;
  activity: (delta: number) => void;
}) {
  const seo = doc.seo,
    patch = (p: Partial<typeof seo>) => change({ ...doc, seo: { ...seo, ...p } }),
    title = seo.title || doc.title,
    description = seo.description || doc.summary;
  return (
    <div className="library-panels">
      <section className="ops-panel">
        {lockedPath ? (
          <p>
            כתובת העמוד <bdi>{doc.path}</bdi>
          </p>
        ) : (
          <Field
            label="כתובת העמוד באתר"
            value={doc.path}
            ltr
            change={(path) => change({ ...doc, path })}
          />
        )}
        <Field label="ביטוי מיקוד" value={seo.focus ?? ""} change={(focus) => patch({ focus })} />
        <Field
          label="כותרת לחיפוש"
          value={seo.title ?? ""}
          placeholder={doc.title}
          change={(title) => patch({ title })}
        />
        <small>{title.length} מתוך 60 תווים מומלצים</small>
        <Field
          label="תיאור לחיפוש"
          value={seo.description ?? ""}
          placeholder={doc.summary}
          change={(description) => patch({ description })}
          lines
        />
        <small>{description.length} מתוך 155 תווים מומלצים</small>
        <Field
          label="כתובת קנונית"
          value={seo.canonical ?? ""}
          placeholder={PUBLIC_ORIGIN + doc.path}
          ltr
          change={(canonical) => patch({ canonical })}
        />
        <Field
          label="כתובת תמונה לשיתוף"
          value={seo.image ?? ""}
          ltr
          change={(image) => patch({ image })}
        />
        <MediaUpload use="image" share activity={activity} apply={(image) => patch({ image })} />
        <label className="ops-check">
          <input
            type="checkbox"
            checked={seo.noindex ?? false}
            onChange={(e) => patch({ noindex: e.target.checked })}
          />
          הסתרה ממנועי חיפוש
        </label>
      </section>
      <section className="ops-panel">
        <h3>המלצות לעריכה</h3>
        {title.length > 60 && <p>כדאי לקצר את הכותרת כדי שתישאר קריאה גם בנייד.</p>}
        {description.length < 60 || description.length > 155 ? (
          <p>כדאי לנסח תיאור קצר שמסביר מה הקוראים ימצאו בעמוד.</p>
        ) : (
          <p>אורך התיאור מתאים לתצוגה המקדימה.</p>
        )}
        {seo.focus && !title.includes(seo.focus) && (
          <p>בדקו אם אפשר לשלב את ביטוי המיקוד בכותרת באופן טבעי.</p>
        )}
      </section>
      <section className="ops-panel ops-snippet">
        <h3>תצוגה בגוגל</h3>
        <small dir="ltr">{seo.canonical || PUBLIC_ORIGIN + doc.path}</small>
        <strong>{title}</strong>
        <p>{description}</p>
      </section>
      <section className="ops-panel">
        <h3>תצוגה בשיתוף</h3>
        <div className="ops-social">
          {/^(https:\/\/|\/[^/])/.test(seo.image ?? "") && <img src={seo.image} alt="" />}
          <strong>{title}</strong>
          <p>{description}</p>
        </div>
      </section>
    </div>
  );
}
