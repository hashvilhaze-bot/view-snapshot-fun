import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { z } from "zod";
import { useSection } from "@/hooks/use-operations";
import { editCms, friendlyError, type PublicConfig } from "@/lib/cms";
import type { Json } from "@/integrations/supabase/types";
import type { ControlSection } from "@/lib/site-controls";
import { publicPages } from "@/lib/site-pages";
import { FetchState, Module } from "./operations";
import "./site-controls.css";

type Props<T> = {
  section: ControlSection;
  title: string;
  intro: string;
  schema: z.ZodType<T>;
  button: string;
  validate?: (v: T) => string;
  children: (value: T, change: (v: T) => void, setBusy: (delta: number) => void) => ReactNode;
};
export function SiteControlPanel<T extends Record<string, Json | undefined>>(props: Props<T>) {
  const q = useSection(props.section, z.object({ version: z.number(), config: props.schema }));
  const [message, setMessage] = useState("");
  return (
    <Module title={props.title}>
      <p className="control-intro">{props.intro}</p>
      <FetchState query={q} />
      {q.data && (
        <ControlForm
          {...props}
          key={q.data.version}
          initial={q.data.config}
          version={q.data.version}
          reload={() => q.refetch()}
          report={setMessage}
        />
      )}
      {message && (
        <p role="status" className="control-result">
          {message}
        </p>
      )}
    </Module>
  );
}
function ControlForm<T extends Record<string, Json | undefined>>({
  section,
  schema,
  button,
  children,
  initial,
  version,
  reload,
  validate,
  report,
}: Props<T> & {
  initial: T;
  version: number;
  reload: () => Promise<unknown>;
  report: (s: string) => void;
}) {
  const [value, setValue] = useState(initial),
    [saving, setSaving] = useState(false),
    [busy, setBusy] = useState(0),
    [err, error] = useState("");
  const client = useQueryClient(),
    router = useRouter(),
    dirty = JSON.stringify(value) !== JSON.stringify(initial);
  const change = (next: T) => {
    setValue(next);
    report("");
    error("");
  };
  async function save() {
    const parsed = schema.safeParse(value),
      msg = validate?.(value);
    if (!parsed.success || msg) {
      error(msg || "בדקו שלכל פריט יש שם וכתובת תקינה.");
      return;
    }
    setSaving(true);
    error("");
    try {
      await editCms(section, section, version, parsed.data);
      await client.invalidateQueries({ queryKey: ["cms-public"] });
      await router.invalidate();
      await reload();
      report("השינויים נשמרו באתר.");
    } catch (e) {
      error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <form
      className="site-control-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!saving && !busy && dirty) void save();
      }}
    >
      <fieldset disabled={saving}>{children(value, change, (d) => setBusy((n) => n + d))}</fieldset>
      {err && (
        <p role="alert" className="control-error">
          {err}{" "}
          <button type="button" onClick={() => void reload()}>
            טעינה מחדש
          </button>
        </p>
      )}
      <div className="control-save">
        <button className="p-btn p-btn-primary" disabled={!dirty || saving || busy > 0}>
          {saving ? "שומר…" : button}
        </button>
        {dirty && (
          <button type="button" onClick={() => change(initial)}>
            ביטול השינויים
          </button>
        )}
      </div>
    </form>
  );
}
export function PageOptions({ cms }: { cms: PublicConfig }) {
  return (
    <datalist id="site-page-choices">
      {publicPages(cms).map((p) => (
        <option key={p.path} value={p.path}>
          {p.name}
        </option>
      ))}
    </datalist>
  );
}
