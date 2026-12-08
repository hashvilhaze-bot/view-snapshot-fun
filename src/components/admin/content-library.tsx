import { designRequest } from "./visual-session";
import type { Inventory } from "@/lib/page-presentation";
import { lazy, Suspense } from "react";
const VisualEditor = lazy(() =>
  import("./visual-editor").then((m) => ({ default: m.VisualEditor })),
);
import { SitePreview } from "./site-preview";
import { useCallback, useState } from "react";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  FileText,
  PanelRightOpen,
  X,
  Globe,
  Layers,
  MapPin,
  Mountain,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/lib/team";
import { friendlyError } from "@/lib/cms";
import {
  actionNames,
  changePostKind,
  emptyDoc,
  kindNames,
  type LibrarySearch,
  libraryEntry,
  libraryRows,
  prefixes,
  singular,
  writeEntry,
  type Entry,
  type Kind,
  type LibraryDoc,
  type LibraryRow,
} from "@/lib/library";
import { coverForArticle } from "@/lib/article-cover";
import { galleries } from "@/lib/galleries";
import { ContentFields, SeoFields } from "./content-form";
import { PageParts } from "./page-parts";
import { FetchState } from "./operations";
import ridge from "@/assets/gallery/khopra-danda.jpg";

type Base = "/admin/content" | "/admin/treks" | "/admin/home";
const icons = {
  trek: Mountain,
  article: BookOpen,
  experience: MapPin,
  destination: Globe,
  page: FileText,
};
function rowState(r: LibraryRow) {
  return r.trashed
    ? "בסל המיחזור"
    : r.live === null
      ? "טיוטה"
      : r.live === r.revision
        ? "מפורסם"
        : "טיוטה לצד פרסום";
}
function cover(r: LibraryRow) {
  const slug = (r.source ?? r.path).split("/").pop() ?? "";
  return r.kind === "article" ? coverForArticle(slug)?.src : galleries[slug]?.[0]?.src;
}
export function ContentLibrary({ search, base }: { search: LibrarySearch; base: Base }) {
  const navigate = useNavigate(),
    { user } = useAuth(),
    access = usePermissions(),
    client = useQueryClient();
  const [filter, setFilter] = useState(""),
    [newKind, setNewKind] = useState<Kind>("article");
  const kinds = Object.keys(kindNames).filter(
    (k) =>
      access.role !== "content_editor" || access.types.includes(k as (typeof access.types)[number]),
  ) as Kind[];
  const kind = base === "/admin/treks" ? "trek" : search.kind,
    rows = useQuery({ queryKey: ["library", user?.id], queryFn: libraryRows, retry: false });
  const id = base === "/admin/home" ? rows.data?.find((r) => r.source === "/")?.id : search.id;
  const entryId = id === "new" ? search.copy : id;
  const item = useQuery({
    queryKey: ["library-entry", user?.id, entryId],
    enabled: !!entryId,
    queryFn: () => libraryEntry(entryId!),
    retry: false,
  });
  const go = (params: LibrarySearch, ignoreBlocker = false) =>
    navigate({
      to: base === "/admin/home" ? "/admin/content" : base,
      search: params,
      ignoreBlocker,
    });
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["library", user?.id] }),
      client.invalidateQueries({ queryKey: ["library-entry", user?.id] }),
      client.invalidateQueries({ queryKey: ["operations", user?.id] }),
      client.invalidateQueries({ queryKey: ["cms-public"] }),
    ]);
  };
  if (rows.isPending || rows.isError) return <FetchState query={rows} />;
  if (id) {
    if (entryId && (item.isPending || item.isError)) return <FetchState query={item} />;
    return (
      <EntryEditor
        key={id + (search.copy ?? "")}
        initialTab={
          search.panel === "visual"
            ? "עורך ויזואלי"
            : search.panel === "seo"
              ? "קידום ושיתוף"
              : search.panel === "preview"
                ? "תצוגה מקדימה"
                : search.panel === "history"
                  ? "גרסאות"
                  : "תוכן"
        }
        id={id}
        kind={item.data?.kind ?? kind ?? kinds[0] ?? "article"}
        entry={item.data}
        copy={!!search.copy && id === "new"}
        back={() => void go({ kind })}
        saved={async (newId) => {
          await refresh();
          if (id === "new") await go({ kind, id: newId }, true);
        }}
        duplicate={(source, k) => void go({ id: "new", kind: k, copy: source })}
      />
    );
  }
  const all = rows.data ?? [],
    visible = all.filter(
      (r) =>
        (!kind || r.kind === kind) &&
        (search.state === "trash" ? r.trashed : !r.trashed) &&
        (search.state !== "draft" || r.revision !== r.live) &&
        (search.state !== "published" || r.live !== null) &&
        (r.title + " " + r.path).toLowerCase().includes(filter.trim().toLowerCase()),
    );
  return (
    <section className="cms-module ops library">
      <header className="library-banner">
        <div>
          <h2>{kind ? kindNames[kind] : "ספריית התוכן"}</h2>
          <p>
            {kind === "trek"
              ? "המסלולים, ימי ההליכה והאפשרויות להרחבה."
              : "עריכה ופרסום של התכנים באתר."}
          </p>
        </div>
        <img src={ridge} alt="" width={720} height={360} />
      </header>
      <div className="library-tools">
        <div className="library-types" role="group" aria-label="סוג תוכן">
          {base !== "/admin/treks" &&
            [undefined, ...kinds].map((k) => (
              <button
                key={k ?? "all"}
                aria-pressed={kind === k}
                onClick={() => void go({ ...search, kind: k })}
              >
                {k ? kindNames[k] : "הכול"}
              </button>
            ))}
        </div>
        <div className="admin-actions">
          {!kind && (
            <label>
              <span className="sr-only">סוג הפריט החדש</span>
              <select
                value={kinds.includes(newKind) ? newKind : kinds[0]}
                onChange={(e) => setNewKind(e.target.value as Kind)}
              >
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {singular[k]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="p-btn p-btn-primary"
            onClick={() =>
              void go({ id: "new", kind: kind ?? (kinds.includes(newKind) ? newKind : kinds[0]) })
            }
          >
            <Plus size={16} /> {kind ? "הוספת " + singular[kind] : "הוספת תוכן"}
          </button>
        </div>
      </div>
      <div className="library-filters">
        <label className="library-search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">חיפוש בספרייה</span>
          <input
            type="search"
            placeholder="חיפוש לפי שם או כתובת"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">מצב הפרסום</span>
          <select
            value={search.state ?? ""}
            onChange={(e) =>
              void go({ ...search, state: (e.target.value as LibrarySearch["state"]) || undefined })
            }
          >
            <option value="">כל המצבים</option>
            <option value="published">מפורסמים</option>
            <option value="draft">טיוטות</option>
            <option value="trash">סל המיחזור</option>
          </select>
        </label>
        <span aria-live="polite">{visible.length} פריטים</span>
      </div>
      {visible.length === 0 ? (
        <p className="ops-empty">אין פריטים שמתאימים לבחירה.</p>
      ) : (
        <ul className="library-cards">
          {visible.map((r) => {
            const Icon = icons[r.kind],
              img = cover(r);
            return (
              <li key={r.id}>
                <button
                  className="library-card"
                  onClick={() => void go({ kind, id: r.id, state: search.state })}
                >
                  {img ? (
                    <img src={img} loading="lazy" alt="" width={112} height={96} />
                  ) : (
                    <span className="library-glyph">
                      <Icon size={25} />
                    </span>
                  )}
                  <span className="library-card-copy">
                    <small>
                      {singular[r.kind]} · {rowState(r)}
                    </small>
                    <strong>{r.title}</strong>
                    <span>{r.summary}</span>
                  </span>
                  <ChevronLeft size={17} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
function EntryEditor({
  id,
  kind: initialKind,
  entry,
  copy,
  back,
  saved,
  duplicate,
  initialTab,
}: {
  id: string;
  kind: Kind;
  entry: Entry | undefined;
  copy: boolean;
  back: () => void;
  saved: (id: string) => Promise<void>;
  duplicate: (id: string, k: Kind) => void;
  initialTab: string;
}) {
  const access = usePermissions();
  const [designRevision, setDesignRevision] = useState(0);
  const refreshDesign = useCallback(() => setDesignRevision((n) => n + 1), []);
  const [visualPending, setVisualPending] = useState(false);
  const [contentArea, setContentArea] = useState<"writing" | "media" | "interaction" | "details">(
    "writing",
  );
  const [previewAnchor, setPreviewAnchor] = useState("");
  const [trekFieldOrder, setTrekFieldOrder] = useState<string[]>([]);
  const [livePreview, setLivePreview] = useState(false);
  const [inlineLayout, openLayout] = useState(false);
  const [uploadCount, setUploadCount] = useState(0);
  const [recordId] = useState(() => (id === "new" ? crypto.randomUUID() : id)),
    [form, setForm] = useState<LibraryDoc>(() =>
      copy && entry
        ? {
            ...entry.doc,
            title: entry.doc.title + " (עותק)",
            path: prefixes[initialKind],
            seo: { ...entry.doc.seo, canonical: "" },
          }
        : (entry?.doc ?? emptyDoc(initialKind)),
    );
  const kind = form.postKind ?? initialKind;
  const systemPage =
    !!entry?.source &&
    (entry.source.split("/").length < 3 ||
      ["/treks/compare", "/destinations/bhutan", "/destinations/tibet"].includes(entry.source));
  const [revision, setRevision] = useState(copy ? 0 : (entry?.revision ?? 0)),
    [dirty, setDirty] = useState(copy),
    [saving, setBusy] = useState(false),
    [note, setNote] = useState(""),
    [failed, setFailed] = useState(false),
    [tab, setTab] = useState(
      initialTab === "עורך ויזואלי" && (id === "new" || access.role === "content_editor")
        ? "תצוגה מקדימה"
        : initialTab,
    );
  const busy = saving || uploadCount > 0;
  const isNew = id === "new",
    trashed = !isNew && !!entry?.trashed;
  useBlocker({
    enableBeforeUnload: dirty || busy || visualPending,
    disabled: !dirty && !busy && !visualPending,
    shouldBlockFn: () =>
      busy || visualPending || !window.confirm("לעזוב את העורך ולוותר על השינויים שטרם נשמרו?"),
  });
  const change = (d: LibraryDoc) => {
    setForm(d);
    setDirty(true);
    setNote("");
  };
  async function convert(target: Kind) {
    const next = changePostKind(form, target),
      parts = form.presentation ?? {};
    if (
      !entry?.source ||
      (parts.cover !== undefined && parts.gallery !== undefined && parts.faq !== undefined)
    ) {
      change(next);
      return;
    }
    setBusy(true);
    try {
      const inventory = await designRequest<Inventory>(
        "site-doc",
        { id: entry && !isNew ? recordId : null, kind, doc: form, inventory: true },
        AbortSignal.timeout(12000),
      );
      next.presentation = {
        ...parts,
        ...(parts.cover === undefined && inventory.cover ? { cover: inventory.cover } : {}),
        ...(parts.gallery === undefined && inventory.gallery.length
          ? { gallery: inventory.gallery }
          : {}),
        ...(parts.faq === undefined && inventory.faq.length ? { faq: inventory.faq } : {}),
      };
      change(next);
      setFailed(false);
    } catch {
      change(next);
      setFailed(false);
      setNote("סוג התוכן נבחר. כדאי לבדוק בתצוגה המקדימה את התמונות והשאלות מתבנית העמוד הקודמת.");
    } finally {
      setBusy(false);
    }
  }
  async function saveBoundContent(next: LibraryDoc, publish: boolean) {
    const rev = await writeEntry(recordId, kind, revision, publish ? "publish" : "draft", next);
    setRevision(rev);
    setForm(next);
    setDirty(false);
    await saved(recordId);
  }
  async function act(op: string, version?: number) {
    if (busy) return;
    if (
      ["trash", "unpublish", "recover", "restore"].includes(op) &&
      !window.confirm(
        (
          {
            trash: "להעביר את הפריט לסל המיחזור?",
            unpublish: "להסיר את הפריט מהפרסום?",
            recover: "להחזיר את הפריט מהסל כטיוטה?",
            restore: dirty
              ? "השינויים שטרם שמרתם יוחלפו. לשחזר את הגרסה שנבחרה לטיוטה?"
              : "לשחזר את הגרסה שנבחרה לטיוטה?",
          } as Record<string, string>
        )[op],
      )
    )
      return;
    if (op === "draft" || op === "publish") {
      const msg = !form.title.trim()
        ? "כדי לשמור, צריך לתת לפריט כותרת."
        : form.path.endsWith("/") && form.path !== entry?.source
          ? "יש להשלים את הכתובת בלשונית קידום ושיתוף."
          : op === "publish" && kind !== "page" && !form.summary.trim()
            ? "יש להוסיף פסקת פתיחה לפני הפרסום."
            : op === "publish" &&
                kind === "trek" &&
                (!form.stages.length ||
                  !form.fields["altitude"]?.trim() ||
                  !form.fields["fit"]?.trim())
              ? "לפרסום טרק צריך למלא גובה מרבי, למי הוא מתאים ולפחות יום מסלול אחד."
              : "";
      if (msg) {
        setNote(msg);
        setFailed(true);
        return;
      }
    }
    setBusy(true);
    setNote("");
    setFailed(false);
    try {
      const rev = await writeEntry(
        recordId,
        kind,
        revision,
        op,
        ["draft", "publish"].includes(op) ? form : null,
        version,
      );
      setRevision(rev);
      setDirty(false);
      if (op === "restore" || op === "recover") setForm((await libraryEntry(recordId)).doc);
      await saved(recordId);
      setNote(
        (
          {
            draft: "הטיוטה נשמרה.",
            publish: "הגרסה פורסמה.",
            trash: "הפריט הועבר לסל המיחזור.",
            recover: "הפריט הוחזר כטיוטה.",
            restore: "הגרסה נשמרה כטיוטה.",
            unpublish: "הפריט הוסר מפרסום.",
          } as Record<string, string>
        )[op] ?? "נשמר.",
      );
    } catch (e) {
      const code = (e as { code?: string })?.code;
      setFailed(true);
      setNote(
        code === "23505"
          ? "הכתובת כבר שייכת לעמוד אחר."
          : code === "22023"
            ? "בדקו את כתובת העמוד, שדות התוכן והקישורים. לפרסום מאמר נדרשת פסקה, ולכל יום הליכה נדרשים מוצא, יעד ותיאור."
            : code === "40001"
              ? "נשמרה גרסה חדשה בחשבון אחר. אפשר להעתיק את העריכה ולפתוח את הפריט מחדש."
              : friendlyError(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="cms-module ops library-editor">
      <button className="library-back" onClick={back}>
        <ArrowLeft size={17} /> חזרה לספרייה
      </button>
      <header className="library-editor-head">
        <span className="p-kicker">
          {singular[kind]}
          {entry && !copy ? " · גרסה " + revision : " · טיוטה חדשה"}
        </span>
        <h2>{form.title || "פריט חדש"}</h2>
        {!isNew && !trashed && tab !== "גרסאות" && (
          <button
            type="button"
            className="library-restore-link"
            disabled={busy || visualPending}
            onClick={() => setTab("גרסאות")}
          >
            שחזור גרסה קודמת
          </button>
        )}
      </header>
      {trashed ? (
        <section className="ops-panel">
          <h3>הפריט בסל המיחזור</h3>
          <button
            className="p-btn p-btn-primary"
            disabled={busy}
            onClick={() => void act("recover")}
          >
            החזרה כטיוטה
          </button>
        </section>
      ) : (
        <>
          <div className="library-tabs" role="group" aria-label="תצוגת העורך">
            {[
              "תוכן",
              "קידום ושיתוף",
              "תצוגה מקדימה",
              ...(!isNew && access.role !== "content_editor" ? ["עורך ויזואלי"] : []),
              "גרסאות",
            ].map((t) => (
              <button
                key={t}
                disabled={busy || visualPending || (t === "עורך ויזואלי" && dirty)}
                aria-pressed={t === tab}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <fieldset disabled={busy} className="library-panels">
            {tab === "עורך ויזואלי" && !isNew && access.role !== "content_editor" && (
              <Suspense fallback={<p role="status">טוענים את העורך…</p>}>
                <VisualEditor
                  id={recordId}
                  kind={kind}
                  doc={form}
                  pendingChange={setVisualPending}
                  leave={setTab}
                  saveContent={saveBoundContent}
                />
              </Suspense>
            )}
            {tab === "תוכן" && (
              <>
                <div className="writing-controls">
                  <button
                    type="button"
                    className="live-trigger"
                    aria-expanded={livePreview}
                    aria-controls={livePreview ? "live-content-preview" : undefined}
                    onClick={() => setLivePreview(!livePreview)}
                  >
                    <PanelRightOpen size={17} />
                    {livePreview ? "סגירת תצוגה חיה" : "פתיחת תצוגה חיה"}
                  </button>
                  <div className="content-areas" role="group" aria-label="בחירת חלק לעריכה">
                    {(
                      [
                        ["writing", "כתיבה"],
                        ["media", "מדיה וקישורים"],
                        ["interaction", "שאלות וטפסים"],
                        ["details", kind === "trek" ? "פרטי המסלול" : "פרטי התוכן"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        type="button"
                        key={key}
                        disabled={visualPending}
                        aria-pressed={contentArea === key}
                        onClick={() => setContentArea(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={livePreview ? "writing-layout has-preview" : "writing-layout"}>
                  {livePreview && (
                    <aside id="live-content-preview" aria-label="תצוגה חיה">
                      <button
                        className="live-close"
                        type="button"
                        aria-label="סגירת חלונית התצוגה"
                        onClick={() => {
                          setLivePreview(false);
                          document.querySelector<HTMLButtonElement>(".live-trigger")?.focus();
                        }}
                      >
                        <X size={18} />
                      </button>
                      <SitePreview
                        kind={kind}
                        id={isNew ? null : recordId}
                        doc={form}
                        live
                        designRevision={designRevision}
                        anchor={previewAnchor}
                        onFieldOrder={kind === "trek" ? setTrekFieldOrder : undefined}
                      />
                    </aside>
                  )}
                  <div
                    className="writing-fields"
                    onFocusCapture={(e) => {
                      const anchor =
                        e.target.closest<HTMLElement>("[data-preview-anchor]")?.dataset[
                          "previewAnchor"
                        ];
                      if (anchor) setPreviewAnchor(anchor);
                    }}
                  >
                    {contentArea === "details" &&
                      (copy || !systemPage) &&
                      access.role !== "content_editor" && (
                        <section className="ops-panel">
                          <label>
                            סוג התוכן
                            <select
                              aria-label="סוג התוכן"
                              value={kind}
                              onChange={(e) => void convert(e.target.value as Kind)}
                            >
                              {Object.entries(singular).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          </label>
                          <small>
                            הכתובת המוצעת היא <bdi>{form.path}</bdi>. סוג התוכן והכתובת הציבורית
                            מתעדכנים בפרסום. כתובת שפורסמה בעבר תמשיך להפנות לעמוד.
                          </small>
                        </section>
                      )}
                    {(contentArea === "media" || contentArea === "interaction") && (
                      <PageParts
                        group={contentArea}
                        id={isNew ? null : recordId}
                        kind={kind}
                        doc={form}
                        change={(presentation) => change({ ...form, presentation })}
                        activity={(delta) => setUploadCount((n) => n + delta)}
                      />
                    )}
                    {(contentArea === "writing" || contentArea === "details") && (
                      <ContentFields
                        detailsOnly={contentArea === "details"}
                        previewOrder={trekFieldOrder}
                        kind={kind}
                        doc={form}
                        change={change}
                        activity={(d) => setUploadCount((n) => n + d)}
                      />
                    )}
                  </div>
                </div>
                {!isNew && access.role !== "content_editor" && (
                  <>
                    <button
                      type="button"
                      disabled={busy || visualPending}
                      onClick={async () => {
                        if (dirty) {
                          try {
                            await saveBoundContent(form, false);
                          } catch {
                            setFailed(true);
                            setNote("שמירת הטיוטה נכשלה.");
                            return;
                          }
                        }
                        openLayout(!inlineLayout);
                      }}
                    >
                      {inlineLayout ? "סגירת עריכת המבנה" : "עריכת כל רכיבי העמוד וגרירה על הקנבס"}
                    </button>
                    {inlineLayout && (
                      <Suspense fallback={<p>טוען מבנה…</p>}>
                        <VisualEditor
                          embedded
                          onDesignSaved={refreshDesign}
                          id={recordId}
                          kind={kind}
                          doc={form}
                          pendingChange={setVisualPending}
                          leave={() => openLayout(false)}
                          saveContent={saveBoundContent}
                        />
                      </Suspense>
                    )}
                  </>
                )}
              </>
            )}
            {tab === "קידום ושיתוף" && (
              <SeoFields
                activity={(delta) => setUploadCount((n) => n + delta)}
                doc={form}
                change={change}
                lockedPath={!isNew && systemPage}
              />
            )}
            {tab === "תצוגה מקדימה" && (
              <SitePreview doc={form} kind={kind} id={isNew ? null : recordId} />
            )}
            {tab === "גרסאות" && (
              <section className="ops-panel">
                <h3>היסטוריית הפריט</h3>
                <p>
                  בחרו גרסה לפי התאריך. השחזור ייצור טיוטה שתוכלו לבדוק בתצוגה המקדימה ולפרסם כשתהיו
                  מוכנים.
                </p>
                {!isNew &&
                  entry?.history.map((h) => (
                    <div key={h.revision} id={"revision-" + h.revision} className="library-history">
                      <div>
                        <strong>
                          גרסה {h.revision} · {actionNames[h.action] ?? h.action}
                        </strong>
                        <small>
                          {h.action === "original"
                            ? "הגרסה הקיימת באתר"
                            : new Date(h.at).toLocaleString("he-IL")}
                          {h.actor && (
                            <>
                              {" "}
                              · <bdi>{h.actor}</bdi>
                            </>
                          )}
                        </small>
                      </div>
                      <button onClick={() => void act("restore", h.revision)}>שחזור לטיוטה</button>
                    </div>
                  ))}
                {isNew && <p>הגרסה הראשונה תופיע אחרי השמירה.</p>}
              </section>
            )}
          </fieldset>
          <div className="library-save">
            <div className="admin-actions">
              <button
                className="p-btn p-btn-primary"
                disabled={busy || (!dirty && !isNew && entry?.live === revision)}
                onClick={() => void act("publish")}
              >
                פרסום
              </button>
              <button
                className="library-secondary"
                disabled={busy || (!dirty && !isNew)}
                onClick={() => void act("draft")}
              >
                שמירת טיוטה
              </button>
            </div>
            {dirty && <small>יש שינויים שטרם נשמרו</small>}
            {!dirty && entry?.published && !isNew && (
              <a href={entry.published.path} target="_blank" rel="noreferrer">
                פתיחת העמוד שפורסם
              </a>
            )}
          </div>
          {!isNew && (
            <details className="library-fold">
              <summary>פעולות נוספות</summary>
              <div className="admin-actions library-fold-body">
                <button disabled={busy} onClick={() => duplicate(id, kind)}>
                  <Layers size={16} /> שכפול לטיוטה
                </button>
                {!!entry?.live &&
                  !["/404", "/privacy", "/accessibility"].includes(entry.source ?? "") && (
                    <button disabled={busy} onClick={() => void act("unpublish")}>
                      הסרה מפרסום
                    </button>
                  )}
                {!["/404", "/privacy", "/accessibility"].includes(entry?.source ?? "") && (
                  <button disabled={busy} onClick={() => void act("trash")}>
                    <Trash2 size={16} /> העברה לסל המיחזור
                  </button>
                )}
              </div>
            </details>
          )}
        </>
      )}
      <p role={failed ? "alert" : "status"} aria-live="polite">
        {busy ? "שומרים…" : note}
      </p>
    </section>
  );
}
