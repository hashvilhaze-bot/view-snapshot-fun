import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { compactEdit, type VisualOp, type LayerRecord } from "@/lib/visual-rules";

export async function designRequest<T>(
  action: string,
  payload: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw Error("נדרשת כניסה למערכת הניהול.");
  const response = await fetch("/api/admin/" + action, {
    method: "POST",
    cache: "no-store",
    ...(signal ? { signal } : {}),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + data.session.access_token,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const info = await response.json().catch(() => ({}));
    throw Error(
      response.status === 409 || info.code === "40001"
        ? "מנהל נוסף שמר גרסה חדשה. השינויים שלך עדיין פתוחים."
        : response.status === 403
          ? "לחשבון הזה אין הרשאת עיצוב."
          : "השמירה או הטעינה לא הושלמה. אפשר לנסות שוב.",
    );
  }
  return response.json();
}
type History = { past: VisualOp[][]; future: VisualOp[][] };
export function useVisualSession(
  id: string,
  initial: Record<string, LayerRecord>,
  pendingChange: (v: boolean) => void,
  onSaved?: () => void,
) {
  const [records, setRecords] = useState(initial),
    ref = useRef(initial);
  const [local, setLocal] = useState<Record<string, VisualOp[]>>({}),
    changes = useRef(local);
  const [history, setHistory] = useState<Record<string, History>>({});
  const [message, setMessage] = useState(""),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false);
  const holdAutosave = useRef(false);
  const serial = useRef(Promise.resolve()),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    mounted = useRef(true);
  const current = (scope: string) => changes.current[scope] ?? ref.current[scope]!.draft;
  const setChanges = useCallback((v: Record<string, VisualOp[]>) => {
    changes.current = v;
    if (mounted.current) setLocal(v);
  }, []);
  const record = useCallback(
    (scope: string, ops: VisualOp[], action: string, rev: number) => {
      const old = ref.current[scope]!;
      const next = {
        ...ref.current,
        [scope]: {
          ...old,
          revision: rev,
          draft: ops,
          ...(action === "publish" ? { live: rev, published: ops } : {}),
          history: [{ revision: rev, action, at: new Date().toISOString() }, ...old.history].slice(
            0,
            30,
          ),
        },
      };
      ref.current = next;
      if (mounted.current) setRecords(next);
      if (changes.current[scope] === ops) {
        const rest = { ...changes.current };
        delete rest[scope];
        setChanges(rest);
      }
    },
    [setChanges],
  );
  const send = useCallback(
    (action: "draft" | "publish" | "restore", scope?: string, version?: number) => {
      clearTimeout(timer.current);
      const task = async () => {
        if (!mounted.current) return;
        setBusy(true);
        setError(false);
        try {
          const keys = scope ? [scope] : Object.keys(changes.current);
          for (const key of keys) {
            const previous = ref.current[key]!,
              ops = current(key);
            if (action === "draft" && !changes.current[key]) continue;
            const rev = await designRequest<number>("visual", {
              id,
              scope: key,
              revision: previous.revision,
              action,
              operations: ops,
              ...(version ? { version } : {}),
            });
            if (action === "restore") {
              const fresh = await designRequest<Record<string, LayerRecord>>("visual-read", { id });
              ref.current = { ...ref.current, [key]: fresh[key]! };
              if (mounted.current) {
                setRecords(ref.current);
                setHistory((h) => ({ ...h, [key]: { past: [], future: [] } }));
              }
              const rest = { ...changes.current };
              delete rest[key];
              setChanges(rest);
            } else record(key, ops, action, rev);
            if (mounted.current) onSaved?.();
          }
          if (mounted.current)
            setMessage(
              action === "publish"
                ? "העיצוב פורסם"
                : action === "restore"
                  ? "הגרסה שוחזרה לטיוטה"
                  : "הטיוטה נשמרה",
            );
        } catch (e) {
          if (mounted.current) {
            setError(true);
            setMessage((e as Error).message);
          }
        } finally {
          if (mounted.current) setBusy(false);
        }
      };
      serial.current = serial.current.then(task, task);
      return serial.current;
    },
    [id, record, setChanges, onSaved],
  );
  function update(scope: string, ops: VisualOp[]) {
    holdAutosave.current = false;
    setChanges({ ...changes.current, [scope]: ops });
    setError(false);
    setMessage("יש שינויים לשמירה");
  }
  function edit(scope: string, op: VisualOp, boundary = 0, capture?: VisualOp) {
    const previous = current(scope);
    setHistory((h) => ({
      ...h,
      [scope]: { past: [...(h[scope]?.past ?? []).slice(-49), previous], future: [] },
    }));
    // Keep the copied version intact when compacting subsequent edits to the same node.
    update(scope, [
      ...previous.slice(0, boundary),
      ...(capture ? [capture] : []),
      ...compactEdit(previous.slice(boundary), op),
    ]);
  }
  function travel(scope: string, back: boolean) {
    const h = history[scope];
    if (!h) return;
    const stack = back ? h.past : h.future,
      last = stack.at(-1);
    if (!last) return;
    const now = current(scope);
    setHistory((all) => ({
      ...all,
      [scope]: back
        ? { past: h.past.slice(0, -1), future: [...h.future, now] }
        : { past: [...h.past, now], future: h.future.slice(0, -1) },
    }));
    update(scope, last);
  }
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!Object.keys(local).length || busy || error || holdAutosave.current) return;
    timer.current = setTimeout(() => void send("draft"), 1000);
    return () => clearTimeout(timer.current);
  }, [local, busy, error, send]);
  const pending = Object.keys(local).length > 0 || busy;
  useEffect(() => {
    pendingChange(pending);
    return () => pendingChange(false);
  }, [pending, pendingChange]);
  async function refresh(scope: string, keep: boolean) {
    holdAutosave.current = keep;
    setBusy(true);
    try {
      const fresh = await designRequest<Record<string, LayerRecord>>("visual-read", { id });
      const current = fresh[scope]!;
      ref.current = { ...ref.current, [scope]: current };
      setRecords(ref.current);
      if (!keep) {
        const rest = { ...changes.current };
        delete rest[scope];
        setChanges(rest);
        setHistory((h) => ({ ...h, [scope]: { past: [], future: [] } }));
      }
      setError(false);
      setMessage(
        keep ? "הטיוטה שלך פתוחה על הגרסה העדכנית. אפשר לשמור אותה." : "נטענה הגרסה העדכנית",
      );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { records, local, history, edit, travel, send, busy, error, message, pending, refresh };
}
