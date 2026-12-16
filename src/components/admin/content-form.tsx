import { StageRow } from "./stage-row";
import { useState, type ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { fieldLabels, type Kind, type LibraryDoc } from "@/lib/library";
import { STAGE_LABELS } from "@/lib/treks/itineraries";
import { fillGaps, suggest } from "@/lib/seo-suggestions";
import { defaultShareImage, PUBLIC_ORIGIN } from "@/lib/public-meta";
import { elementNames, newBlock } from "@/lib/editorial-blocks";
import { BlockFields } from "./block-fields";
import { ParagraphEditor, RichTextField } from "./paragraph-editor";
import {
  journalRuns,
  storedRuns,
  textOf,
  headingLevel,
  type HeadingLevel,
} from "@/lib/inline-text";
import { FormattedText } from "../formatted-text";
import { MediaUpload } from "./media-upload";

function Field({
  label,
  value,
  change,
  lines = false,
  ltr = false,
  placeholder,
  anchor,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  lines?: boolean;
  ltr?: boolean;
  placeholder?: string;
  anchor?: string | undefined;
}) {
  const idProps = {
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change(e.target.value),
    dir: ltr ? "ltr" : undefined,
    placeholder,
  };
  return (
    <label data-preview-anchor={anchor}>
      {label}
      {lines ? <textarea rows={3} {...idProps} /> : <input {...idProps} />}
    </label>
  );
}
function Fold({
  title,
  children,
  autoOpen,
  anchor,
}: {
  title: string;
  children: ReactNode;
  autoOpen?: boolean;
  anchor?: string;
}) {
  return (
    <details className="library-fold" data-preview-anchor={anchor} open={autoOpen || undefined}>
      <summary>
        <span>{title}</span>
        <span className="fold-affordance">
          <span className="fold-edit">עריכה</span>
          <span className="fold-close">סגירה</span>
          <ChevronDown size={16} aria-hidden="true" />
        </span>
      </summary>
      <div className="library-fold-body">{children}</div>
    </details>
  );
}
function HeadingSelect({
  value,
  change,
  label,
}: {
  value: HeadingLevel;
  change: (v: HeadingLevel) => void;
  label: string;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value as HeadingLevel)}
      >
        {headingLevel.options.map((v) => (
          <option key={v} value={v}>
            {v.toUpperCase()}
          </option>
        ))}
      </select>
    </label>
  );
}
function reorder<T>(rows: T[], index: number, by: number) {
  const result = [...rows];
  const [row] = result.splice(index, 1);
  result.splice(index + by, 0, row!);
  return result;
}
function RowActions({
  item,
  index,
  size,
  move,
  remove,
}: {
  item: string;
  index: number;
  size: number;
  move: (by: number) => void;
  remove: () => void;
}) {
  return (
    <select
      className="row-tools"
      aria-label={"פעולות " + item}
      value=""
      onChange={(e) => {
        const action = e.target.value;
        if (action === "up") move(-1);
        if (action === "down") move(1);
        if (action === "remove") remove();
      }}
    >
      <option value="">פעולות {item}</option>
      <option value="up" disabled={!index}>
        הזזה למעלה
      </option>
      <option value="down" disabled={index + 1 === size}>
        הזזה למטה
      </option>
      <option value="remove">הסרה מהטיוטה</option>
    </select>
  );
}
export function ContentFields({
  kind,
  doc,
  change,
  activity,
  chaptersOnly = false,
  detailsOnly = false,
  previewOrder = [],
  stageId,
  pickStage,
  trekPanel,
}: {
  activity: (n: number) => void;
  chaptersOnly?: boolean;
  detailsOnly?: boolean;
  previewOrder?: string[];
  stageId?: string;
  pickStage?: (id: string) => void;
  trekPanel?: string;
  kind: Kind;
  doc: LibraryDoc;
  change: (d: LibraryDoc) => void;
}) {
  const patch = (p: Partial<LibraryDoc>) => change({ ...doc, ...p });
  const [editing, setEditing] = useState(!doc.title);
  const [newChapter, setNewChapter] = useState("");
  const detailKeys = Object.keys(fieldLabels[kind]);
  if (kind === "trek") detailKeys.push("stages", "extensions");
  const orderedKeys =
    kind === "trek"
      ? [...new Set([...previewOrder.filter((key) => detailKeys.includes(key)), ...detailKeys])]
      : detailKeys;
  const journal =
    kind === "article" &&
    ["/knowledge/nepal-planning", "/knowledge/nepal-close-up", "/knowledge/himalayas"].includes(
      doc.path,
    );
  return (
    <>
      {!chaptersOnly && !detailsOnly && (
        <>
          <section className="ops-panel library-intro" data-preview-anchor="@hero">
            <div className="library-panel-head">
              <h3>כותרת ופתיח</h3>
              <button onClick={() => setEditing(!editing)} aria-expanded={editing}>
                {editing ? "סיום העריכה" : "עריכת הכותרת והפתיח"}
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
                <ParagraphEditor
                  label="פסקת פתיחה"
                  runs={storedRuns(doc.summary, doc.summaryRich) ?? [{ text: doc.summary }]}
                  change={(summaryRich) => patch({ summary: textOf(summaryRich), summaryRich })}
                />
              </>
            ) : (
              <>
                <h4>{doc.title}</h4>
                <p>
                  <FormattedText text={doc.summary} runs={doc.summaryRich} />
                </p>
              </>
            )}
          </section>
        </>
      )}
      {detailsOnly && (
        <section className="ops-panel">
          {orderedKeys
            .filter(
              (key) =>
                !trekPanel ||
                (trekPanel === "trekDays"
                  ? key === "stages"
                  : ["walkingDays", "totalDays", "effortLabel", "altitude", "character"].includes(
                      key,
                    )),
            )
            .map((key) => {
              if (key === "walkingDays" || key === "totalDays") {
                const computed =
                  key === "walkingDays"
                    ? doc.stages.filter((d) => d.kind === "walk").length
                    : doc.stages.length;
                return (
                  <label key={key} data-preview-anchor={"@trek:" + key}>
                    {fieldLabels.trek[key]}
                    <input
                      inputMode="numeric"
                      value={doc.fields[key] ?? ""}
                      placeholder={"אוטומטי · " + computed}
                      onChange={(e) => {
                        if (/^(?:[1-9]\d{0,2})?$/.test(e.target.value))
                          patch({ fields: { ...doc.fields, [key]: e.target.value } });
                      }}
                    />
                    <small>
                      {doc.fields[key]
                        ? "ערך ידני. מחקו את המספר לחישוב אוטומטי."
                        : "מחושב לפי ימי המסלול. אפשר להזין מספר אחר."}
                    </small>
                  </label>
                );
              }
              if (key === "stages")
                return (
                  <Fold
                    key={key}
                    anchor="@trek:stages"
                    autoOpen={!!trekPanel}
                    title={"ימי המסלול (" + doc.stages.length + ")"}
                  >
                    {doc.stages.map((s, i) => {
                      const changeStage = (key: string, value: string) =>
                        patch({
                          stages: doc.stages.map((d, n) => (n === i ? { ...d, [key]: value } : d)),
                        });
                      return (
                        <StageRow
                          key={s.id}
                          doc={doc}
                          i={i}
                          patch={patch}
                          selected={stageId}
                          onPick={pickStage}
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
                          <div className="library-pair">
                            {(
                              [
                                ["startElevation", "גובה התחלתי במטרים"],
                                ["maxElevation", "גובה מרבי במטרים"],
                              ] as const
                            ).map(([key, label]) => (
                              <label key={key}>
                                {label}
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]{0,4}"
                                  maxLength={4}
                                  value={s[key] ?? ""}
                                  onChange={(e) => {
                                    if (/^[0-9]*$/.test(e.target.value))
                                      changeStage(key, e.target.value);
                                  }}
                                />
                              </label>
                            ))}
                          </div>
                          {(["time", "story"] as const).map((k) => (
                            <RichTextField
                              key={k}
                              label={k === "time" ? "משך משוער" : "תיאור היום"}
                              value={s[k]}
                              formats={doc.stageFormats?.[s.id]?.[k]}
                              change={(v, runs) =>
                                patch({
                                  stages: doc.stages.map((d) =>
                                    d.id === s.id ? { ...d, [k]: v } : d,
                                  ),
                                  stageFormats: {
                                    ...doc.stageFormats,
                                    [s.id]: { ...doc.stageFormats?.[s.id], [k]: runs },
                                  },
                                })
                              }
                            />
                          ))}
                        </StageRow>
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
                );
              if (key === "extensions")
                return (
                  <Fold
                    key={key}
                    anchor="@trek:extensions"
                    title={"הרחבות ושילובים (" + doc.extensions.length + ")"}
                  >
                    {doc.extensions.map((x, i) => (
                      <div className="library-group" key={i}>
                        {(["title", "description", "timing", "stages"] as const).map((key, n) => (
                          <RichTextField
                            key={key}
                            label={
                              [
                                "שם ההרחבה",
                                "תיאור ההרחבה",
                                "תוספת זמן",
                                "תחנות בדרך, אחת בכל שורה",
                              ][n]!
                            }
                            value={key === "stages" ? (x.stages ?? []).join("\n") : x[key]}
                            formats={doc.extensionFormats?.[i]?.[key]}
                            change={(v, runs) =>
                              patch({
                                extensionFormats: doc.extensions.map((_, j) =>
                                  j === i
                                    ? { ...doc.extensionFormats?.[i], [key]: runs }
                                    : (doc.extensionFormats?.[j] ?? null),
                                ),
                                extensions: doc.extensions.map((a, j) =>
                                  j === i
                                    ? { ...a, [key]: key === "stages" ? v.split("\n") : v }
                                    : a,
                                ),
                              })
                            }
                          />
                        ))}
                        <RowActions
                          item="להרחבה"
                          index={i}
                          size={doc.extensions.length}
                          move={(by) =>
                            patch({
                              extensions: reorder(doc.extensions, i, by),
                              ...(doc.extensionFormats
                                ? {
                                    extensionFormats: reorder(
                                      doc.extensions.map(
                                        (_, j) => doc.extensionFormats?.[j] ?? null,
                                      ),
                                      i,
                                      by,
                                    ),
                                  }
                                : {}),
                            })
                          }
                          remove={() =>
                            patch({
                              extensions: doc.extensions.filter((_, n) => n !== i),
                              ...(doc.extensionFormats
                                ? {
                                    extensionFormats: doc.extensionFormats.filter(
                                      (_, j) => j !== i,
                                    ),
                                  }
                                : {}),
                            })
                          }
                        />
                      </div>
                    ))}
                    <button
                      onClick={() =>
                        patch({
                          extensions: [
                            ...doc.extensions,
                            { title: "", description: "", timing: "" },
                          ],
                        })
                      }
                    >
                      <Plus size={16} /> הוספת הרחבה
                    </button>
                  </Fold>
                );
              if (kind === "trek" || ["quickAnswer", "surprise", "combine"].includes(key))
                return (
                  <RichTextField
                    key={key}
                    anchor={kind === "trek" ? "@trek:" + key : undefined}
                    label={fieldLabels[kind][key]!}
                    value={doc.fields[key] ?? ""}
                    formats={doc.fieldFormats?.[key]}
                    change={(value, runs) =>
                      patch({
                        fields: { ...doc.fields, [key]: value },
                        fieldFormats: { ...doc.fieldFormats, [key]: runs },
                      })
                    }
                  />
                );
              return (
                <Field
                  key={key}
                  label={fieldLabels[kind][key]!}
                  value={doc.fields[key] ?? ""}
                  lines
                  change={(v) => patch({ fields: { ...doc.fields, [key]: v } })}
                />
              );
            })}
        </section>
      )}
      {!detailsOnly && (
        <section className="library-chapters">
          <h3>פרקי תוכן</h3>
          {doc.sections.map((s, i) => {
            const update = (p: Partial<typeof s>) =>
              patch({ sections: doc.sections.map((a, n) => (n === i ? { ...a, ...p } : a)) });
            return (
              <Fold
                key={s.id}
                anchor={s.id}
                autoOpen={s.id === newChapter}
                title={s.title || "פרק " + (i + 1)}
              >
                <div className="chapter-heading">
                  <Field label="כותרת הפרק" value={s.title} change={(title) => update({ title })} />
                  <HeadingSelect
                    label="רמת כותרת הפרק"
                    value={s.level ?? "h2"}
                    change={(level) => update({ level })}
                  />
                </div>
                {s.blocks.map((b, j) => (
                  <div className="library-block" key={j}>
                    {typeof b === "object" && "type" in b ? (
                      <BlockFields
                        block={b}
                        formats={s.formats?.[j]}
                        activity={activity}
                        change={(v, runs) =>
                          update({
                            blocks: s.blocks.map((x, n) => (n === j ? v : x)),
                            ...(runs
                              ? {
                                  formats: s.blocks.map((_, n) =>
                                    n === j ? runs : (s.formats?.[n] ?? null),
                                  ),
                                }
                              : {}),
                          })
                        }
                      />
                    ) : typeof b === "string" ? (
                      <ParagraphEditor
                        label={"פסקה " + (j + 1)}
                        runs={
                          storedRuns(b, s.formats?.[j]) ??
                          (journal ? journalRuns(b) : [{ text: b }])
                        }
                        change={(runs) => {
                          const formats = s.blocks.map((_, n) =>
                            n === j ? runs : (s.formats?.[n] ?? null),
                          );
                          update({
                            blocks: s.blocks.map((x, n) => (n === j ? textOf(runs) : x)),
                            formats,
                          });
                        }}
                      />
                    ) : (
                      <div className="chapter-heading">
                        <Field
                          label="כותרת משנה"
                          value={b.heading}
                          change={(heading) =>
                            update({
                              blocks: s.blocks.map((x, n) => (n === j ? { ...b, heading } : x)),
                            })
                          }
                        />
                        <HeadingSelect
                          label="רמת כותרת המשנה"
                          value={b.level ?? "h3"}
                          change={(level) =>
                            update({
                              blocks: s.blocks.map((x, n) => (n === j ? { ...b, level } : x)),
                            })
                          }
                        />
                      </div>
                    )}
                    <RowActions
                      item={typeof b === "string" ? "לפסקה" : "לרכיב"}
                      index={j}
                      size={s.blocks.length}
                      move={(by) =>
                        update({
                          blocks: reorder(s.blocks, j, by),
                          ...(s.formats
                            ? {
                                formats: reorder(
                                  s.blocks.map((_, n) => s.formats?.[n] ?? null),
                                  j,
                                  by,
                                ),
                              }
                            : {}),
                        })
                      }
                      remove={() =>
                        update({
                          blocks: s.blocks.filter((_, n) => n !== j),
                          ...(s.formats ? { formats: s.formats.filter((_, n) => n !== j) } : {}),
                        })
                      }
                    />
                  </div>
                ))}
                <div className="chapter-actions">
                  <select
                    aria-label="הוספת רכיב לפרק"
                    value=""
                    onChange={(e) => {
                      const choice = e.target.value;
                      if (choice)
                        update({
                          blocks: [
                            ...s.blocks,
                            choice === "paragraph"
                              ? ""
                              : choice === "heading"
                                ? { heading: "", level: "h3" }
                                : newBlock(choice as keyof typeof elementNames),
                          ],
                        });
                    }}
                  >
                    <option value="">＋ הוספת רכיב</option>
                    <option value="paragraph">פסקה</option>
                    <option value="heading">כותרת משנה</option>
                    {Object.entries(elementNames).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <RowActions
                    item="לפרק"
                    index={i}
                    size={doc.sections.length}
                    move={(by) => patch({ sections: reorder(doc.sections, i, by) })}
                    remove={() => patch({ sections: doc.sections.filter((_, n) => n !== i) })}
                  />
                </div>
              </Fold>
            );
          })}
          <button
            onClick={() => {
              const id = crypto.randomUUID();
              setNewChapter(id);
              patch({ sections: [...doc.sections, { id, title: "", blocks: [""] }] });
            }}
          >
            <Plus size={16} /> הוספת פרק
          </button>
        </section>
      )}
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
  const hints = suggest(doc, PUBLIC_ORIGIN, defaultShareImage);
  const seo = doc.seo,
    patch = (p: Partial<typeof seo>) => change({ ...doc, seo: { ...seo, ...p } }),
    title = seo.title || hints.title,
    description = seo.description || hints.description;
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
            change={(path) =>
              change({
                ...doc,
                path,
                seo:
                  seo.canonical === PUBLIC_ORIGIN + doc.path
                    ? { ...seo, canonical: path.startsWith("/") ? PUBLIC_ORIGIN + path : "" }
                    : seo,
              })
            }
          />
        )}
        <button type="button" onClick={() => patch(fillGaps(seo, hints))}>
          מילוי שדות ריקים לפי התוכן
        </button>
        <small>ההצעות מבוססות על הכותרת, הפתיח והתמונות בעמוד. אפשר לשנות אותן לפני הפרסום.</small>
        <Field
          placeholder={hints.focus}
          label="ביטוי מיקוד"
          value={seo.focus ?? ""}
          change={(focus) => patch({ focus })}
        />
        <Field
          label="כותרת לחיפוש"
          value={seo.title ?? ""}
          placeholder={hints.title}
          change={(title) => patch({ title })}
        />
        <small>{title.length} מתוך 60 תווים מומלצים</small>
        <Field
          label="תיאור לחיפוש"
          value={seo.description ?? ""}
          placeholder={hints.description}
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
          placeholder={hints.image}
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
          {/^(https:\/\/|\/[^/])/.test(seo.image || hints.image) && (
            <img src={seo.image || hints.image} alt="" />
          )}
          <strong>{title}</strong>
          <p>{description}</p>
        </div>
      </section>
    </div>
  );
}
