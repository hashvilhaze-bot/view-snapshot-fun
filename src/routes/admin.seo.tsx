import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { editCms, pageSettingsSchema, type Seo } from "@/lib/cms";
import { sitePages } from "@/lib/site-pages";
import { fillGaps, concise } from "@/lib/seo-suggestions";
import { PUBLIC_ORIGIN } from "@/lib/public-meta";
import { useSave, useSection } from "@/hooks/use-operations";
import { FetchState, Module } from "@/components/admin/operations";
import { libraryRows } from "@/lib/library";
import { useAuth } from "@/hooks/use-auth";
import { MediaUpload } from "@/components/admin/media-upload";
export const Route = createFileRoute("/admin/seo")({ component: SeoPage });
async function getDefaults(path: string) {
  const response = await fetch(path, {
    headers: { Accept: "text/html" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Page unavailable");
  const doc = new DOMParser().parseFromString(await response.text(), "text/html");
  const field = (name: string) => {
    const tag = doc.querySelector('meta[property="og:' + name + '"]');
    return tag?.getAttribute("data-default") || tag?.getAttribute("content") || "";
  };
  return {
    title: field("title"),
    description: field("description"),
    image: field("image"),
    heading: doc.querySelector("h1")?.textContent?.trim() ?? "",
  };
}
function SeoPage() {
  const { user } = useAuth();
  const catalog = useQuery({ queryKey: ["library", user?.id], queryFn: libraryRows, retry: false });
  const [path, setPath] = useState("/"),
    [dirty, setDirty] = useState(false);
  const libraryItem = catalog.data?.find((item) => item.path === path && !item.trashed);
  const choices = new Map(sitePages.map((p) => [p.path, p.name]));
  for (const row of catalog.data ?? []) if (!row.trashed) choices.set(row.path, row.title);
  const q = useSection("seo", pageSettingsSchema, { path }),
    defaults = useQuery({
      queryKey: ["page-defaults", path],
      queryFn: () => getDefaults(path),
      enabled: !catalog.isPending && !libraryItem,
      staleTime: 60000,
    });
  return (
    <Module title="ניהול SEO">
      <label>
        עמוד או מאמר
        <select
          value={path}
          onChange={(e) => {
            if (!dirty || window.confirm("לעבור לעמוד אחר ולוותר על השינויים שטרם נשמרו?")) {
              setDirty(false);
              setPath(e.target.value);
            }
          }}
        >
          {[...choices].map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <FetchState query={q} />
      {libraryItem ? (
        <div className="ops-panel">
          <h3>{libraryItem.title}</h3>
          <p>אפשר לערוך את הכותרת והתיאור ולבדוק איך העמוד ייראה בחיפוש ובשיתוף לפני הפרסום.</p>
          <Link to="/admin/content" search={{ id: libraryItem.id, panel: "seo" }}>
            עריכת קידום ושיתוף
          </Link>
        </div>
      ) : (
        <FetchState query={defaults} />
      )}
      {!libraryItem && q.data && defaults.data && (
        <SeoEditor
          key={path + q.data.version}
          path={path}
          initial={q.data.config}
          version={q.data.version}
          defaults={defaults.data}
          dirty={setDirty}
          reload={() => q.refetch()}
        />
      )}
    </Module>
  );
}
function SeoEditor({
  path,
  initial,
  version,
  defaults,
  dirty,
  reload,
}: {
  path: string;
  initial: Seo;
  version: number;
  defaults: Awaited<ReturnType<typeof getDefaults>>;
  dirty: (v: boolean) => void;
  reload: () => Promise<unknown>;
}) {
  const [uploads, setUploads] = useState(0);
  const [form, setForm] = useState(initial),
    save = useSave(),
    client = useQueryClient(),
    router = useRouter();
  const title = form.title || defaults.title,
    description = form.description || defaults.description,
    image = form.image || defaults.image,
    focus = form.focus?.trim();
  const update = (next: Seo) => {
    setForm(next);
    dirty(true);
  };
  const checks = [
    { ok: title.length >= 25 && title.length <= 60, txt: "כותרת ברורה באורך של כ־25 עד 60 תווים" },
    {
      ok: description.length >= 70 && description.length <= 160,
      txt: "תיאור שמסביר מה מחכה לקורא, באורך של כ־70 עד 160 תווים",
    },
    { ok: !!image, txt: "תמונה לתצוגת השיתוף" },
    ...(focus
      ? [
          { ok: title.includes(focus), txt: "ביטוי המיקוד מופיע בכותרת" },
          { ok: description.includes(focus), txt: "ביטוי המיקוד מופיע בתיאור" },
        ]
      : []),
  ];
  return (
    <div className="ops-split">
      <form
        className="ops-panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (uploads) return;
          void save.run(async () => {
            await editCms("seo", path, version, form);
            dirty(false);
            await client.invalidateQueries({ queryKey: ["cms-public"] });
            await router.invalidate();
            await reload();
          });
        }}
      >
        <button
          type="button"
          onClick={() =>
            update(
              fillGaps(form, {
                title: defaults.title,
                description: concise(defaults.description, 155),
                focus: concise(defaults.title.split("|")[0] || defaults.heading, 80),
                image: defaults.image,
              }),
            )
          }
        >
          מילוי שדות ריקים לפי התוכן
        </button>
        <label>
          ביטוי מיקוד
          <input
            value={form.focus ?? ""}
            maxLength={100}
            onChange={(e) => update({ ...form, focus: e.target.value })}
          />
        </label>
        <label>
          כותרת לחיפוש · {title.length} תווים
          <input
            value={form.title ?? ""}
            maxLength={130}
            placeholder={defaults.title}
            onChange={(e) => update({ ...form, title: e.target.value })}
          />
        </label>
        <label>
          תיאור · {description.length} תווים
          <textarea
            value={form.description ?? ""}
            maxLength={400}
            placeholder={defaults.description}
            onChange={(e) => update({ ...form, description: e.target.value })}
          />
        </label>
        <label>
          כתובת תמונת השיתוף
          <input
            dir="ltr"
            type="url"
            pattern="https://.+"
            value={form.image ?? ""}
            placeholder={defaults.image}
            onChange={(e) => update({ ...form, image: e.target.value })}
          />
        </label>
        <MediaUpload
          use="image"
          share
          activity={(delta) => setUploads((n) => n + delta)}
          apply={(url) => update({ ...form, image: new URL(url, PUBLIC_ORIGIN).href })}
        />
        <label className="ops-check">
          <input
            type="checkbox"
            checked={!!form.noindex}
            onChange={(e) => update({ ...form, noindex: e.target.checked })}
          />
          להסתיר את העמוד ממנועי חיפוש ולהסיר אותו ממפת האתר
        </label>
        <small>שדה ריק משתמש בברירת המחדל של העמוד.</small>
        <button disabled={save.saving || uploads > 0}>שמירת הגדרות SEO</button>
        <p role="status">{save.message}</p>
      </form>
      <aside className="ops-panel">
        <h3>תצוגה משוערת בגוגל</h3>
        <div className="ops-snippet">
          <small dir="ltr">{new URL(path, PUBLIC_ORIGIN).href}</small>
          <strong>{title}</strong>
          <p>{description}</p>
        </div>
        <h3>שיתוף ברשתות</h3>
        <div className="ops-social">
          {/^https:\/\//.test(image) && <img src={image} alt="" referrerPolicy="no-referrer" />}
          <strong>{title}</strong>
          <p>{description}</p>
        </div>
        <h3>המלצות לשיפור</h3>
        <ul>
          {checks.map((c) => (
            <li key={c.txt}>
              {c.ok ? "✓" : "כדאי לבדוק"} · {c.txt}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
