import { useRef, type ReactNode } from "react";
import { ArrowUp, ArrowDown, Copy, GripVertical, Trash2 } from "lucide-react";
import type { LibraryDoc } from "@/lib/library";
export function StageRow({
  doc,
  i,
  patch,
  onPick,
  selected,
  children,
}: {
  doc: LibraryDoc;
  i: number;
  patch: (p: Partial<LibraryDoc>) => void;
  onPick?: ((id: string) => void) | undefined;
  selected?: string | undefined;
  children: ReactNode;
}) {
  const rows = doc.stages,
    s = rows[i]!,
    handle = useRef<number | null>(null);
  const move = (to: number) => {
    if (to === i || to < 0 || to >= rows.length) return;
    const stages = rows.slice();
    stages.splice(i, 1);
    stages.splice(to, 0, s);
    patch({ stages });
    onPick?.(s.id);
  };
  const copy = () => {
    const id = crypto.randomUUID(),
      stages = rows.slice();
    stages.splice(i + 1, 0, { ...s, id });
    const formats = doc.stageFormats?.[s.id];
    patch({
      stages,
      ...(formats ? { stageFormats: { ...doc.stageFormats, [id]: structuredClone(formats) } } : {}),
    });
    onPick?.(id);
  };
  const remove = () => {
    if (!window.confirm("למחוק את יום " + (i + 1) + " מהטיוטה? שאר הימים ימוספרו מחדש.")) return;
    const stages = rows.filter((_, n) => n !== i);
    patch({
      stages,
      stageFormats: Object.fromEntries(
        Object.entries(doc.stageFormats ?? {}).filter(([id]) => id !== s.id),
      ),
    });
    if (selected === s.id) onPick?.(stages[Math.min(i, stages.length - 1)]?.id ?? "");
  };
  return (
    <div
      className="stage-row"
      data-stage-index={i}
      data-current={selected === s.id}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("application/x-hashvil-stage")) {
          e.preventDefault();
          e.currentTarget.dataset["over"] = "true";
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          delete e.currentTarget.dataset["over"];
      }}
      onDrop={(e) => {
        const id = e.dataTransfer.getData("application/x-hashvil-stage");
        const from = rows.findIndex((d) => d.id === id);
        if (from < 0) return;
        e.preventDefault();
        delete e.currentTarget.dataset["over"];
        const stages = rows.slice();
        stages.splice(i, 0, ...stages.splice(from, 1));
        patch({ stages });
        onPick?.(id);
      }}
    >
      <div className="stage-tools">
        <span
          title="גרירה לשינוי הסדר"
          className="stage-grip"
          draggable
          onDragStart={(e) => {
            e.stopPropagation();
            e.dataTransfer.setData("application/x-hashvil-stage", s.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") {
              handle.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => (handle.current = null)}
          onPointerUp={(e) => {
            if (handle.current !== e.pointerId) return;
            handle.current = null;
            const target = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLElement>("[data-stage-index]");
            if (target) move(Number(target.dataset["stageIndex"]));
          }}
        >
          <GripVertical size={18} aria-hidden />
          גרירה
        </span>
        <button
          type="button"
          aria-label={"הזזת יום " + (i + 1) + " למעלה"}
          disabled={!i}
          onClick={() => move(i - 1)}
        >
          <ArrowUp size={15} />
        </button>
        <button
          type="button"
          aria-label={"הזזת יום " + (i + 1) + " למטה"}
          disabled={i === rows.length - 1}
          onClick={() => move(i + 1)}
        >
          <ArrowDown size={15} />
        </button>
        <button type="button" disabled={rows.length >= 65} onClick={copy}>
          <Copy size={15} />
          שכפול
        </button>
        <button type="button" onClick={remove}>
          <Trash2 size={15} />
          מחיקה
        </button>
      </div>
      <details className="library-fold" {...(onPick ? { open: selected === s.id } : {})}>
        <summary
          onClick={(e) => {
            if (onPick) {
              e.preventDefault();
              onPick(selected === s.id ? "" : s.id);
            }
          }}
        >
          יום {i + 1}
          {s.start ? " · " + s.start + " ← " + s.end : ""}{" "}
          <span className="fold-affordance">
            <span className="fold-edit">עריכה</span>
            <span className="fold-close">סגירה</span>
          </span>
        </summary>
        <div className="library-fold-body">{children}</div>
      </details>
    </div>
  );
}
