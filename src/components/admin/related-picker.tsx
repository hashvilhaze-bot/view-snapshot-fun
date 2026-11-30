import { useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { libraryEntry, kindNames, singular } from "@/lib/library";
import { relatedOptions, resolveRelated } from "@/lib/related-content";
import { useAuth } from "@/hooks/use-auth";
export function RelatedPicker({
  path,
  sourceId,
  value,
  change,
}: {
  path: string;
  sourceId: string | null;
  value: string[] | undefined;
  change: (v: string[] | undefined) => void;
}) {
  const { cms } = useRouteContext({ from: "__root__" }),
    { user } = useAuth();
  const entry = useQuery({
    queryKey: ["library-entry", user?.id, sourceId],
    enabled: !!sourceId,
    queryFn: () => libraryEntry(sourceId!),
  });
  const [query, search] = useState(""),
    [kind, filter] = useState("");
  const rows = relatedOptions(cms).filter(
    (p) => p.path !== path && p.path !== entry.data?.published?.path,
  );
  const selected = value ?? [],
    used = new Set(selected.map((p) => resolveRelated(cms, p)));
  const matches = rows.filter(
    (r) =>
      (!kind || r.kind === kind) &&
      !used.has(r.path) &&
      (r.name + " " + r.path).includes(query.trim()),
  );
  function move(i: number, j: number) {
    const next = [...selected];
    next.splice(j, 0, next.splice(i, 1)[0]!);
    change(next);
  }
  return (
    <div className="related-picker">
      <p>
        בחרו אילו כרטיסים יופיעו בסוף העמוד ובאיזה סדר. במאמרים אפשר גם לחזור להמלצות האוטומטיות.
      </p>
      <ol>
        {selected.map((p, i) => (
          <li key={p}>
            <span>
              {rows.find((r) => r.path === resolveRelated(cms, p))?.name ||
                p + " (לא זמין בשלב זה)"}
            </span>
            <button type="button" disabled={!i} onClick={() => move(i, i - 1)}>
              למעלה
            </button>
            <button
              type="button"
              disabled={i + 1 === selected.length}
              onClick={() => move(i, i + 1)}
            >
              למטה
            </button>
            <button type="button" onClick={() => change(selected.filter((_, j) => i !== j))}>
              הסרה
            </button>
          </li>
        ))}
      </ol>
      <label>
        חיפוש תוכן לקישור
        <input value={query} onChange={(e) => search(e.target.value)} />
      </label>
      <label>
        סינון לפי סוג
        <select value={kind} onChange={(e) => filter(e.target.value)}>
          <option value="">כל סוגי התוכן</option>
          {Object.entries(kindNames).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <div className="related-options">
        {matches.map((o) => (
          <button
            type="button"
            key={o.path}
            disabled={selected.length >= 40}
            onClick={() => change([...selected, o.path])}
          >
            {o.name} · {singular[o.kind]}
          </button>
        ))}
        {!matches.length && <p>אין תוצאות מתאימות.</p>}
      </div>
      {value === undefined ? (
        <button type="button" onClick={() => change([])}>
          הסתרת ההמלצות בעמוד
        </button>
      ) : (
        <button type="button" onClick={() => change(undefined)}>
          חזרה לברירת המחדל
        </button>
      )}
    </div>
  );
}
