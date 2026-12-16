import { ParagraphEditor } from "./paragraph-editor";
import { storedRuns, textOf } from "@/lib/inline-text";
import { ContentFields } from "./content-form";
import { SlideControls } from "./visual-slides";
import { PageParts } from "./page-parts";
import { DragContext, useDropElement } from "./drag-context";
import { touchDrag } from "./touch-drag";
import {
  readDrag,
  writeDrag,
  placement,
  isDescendant,
  type DragItem,
  type Placement,
} from "@/lib/visual-drag";
import "./visual-editor.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  Copy,
  Eye,
  FileText,
  Layers,
  Monitor,
  Tablet,
  Smartphone,
  PanelTop,
  Plus,
  Redo2,
  Undo2,
  Settings2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  Globe,
  Check,
  MousePointer2,
} from "lucide-react";
import type { Kind, LibraryDoc } from "@/lib/library";
import type { SiteDocument, SiteElement } from "@/lib/site-document";
import { renderFragment } from "@/lib/site-html";
import { visualScene, tagNames, block, type Scene, type PickNode } from "@/lib/visual-scene";
import {
  normalizeLayers,
  type LayerRecord,
  type VisualOp,
  type VisualPatch,
} from "@/lib/visual-rules";
import { VisualFrame } from "./visual-frame";
import { VisualContextMenu, type MenuPoint, type MenuCommand } from "./visual-context-menu";
import { ElementPanel } from "./visual-fields";
import { designRequest, useVisualSession } from "./visual-session";
import { logoUrl } from "@/lib/brand-assets";
type Bundle = { document: SiteDocument; records: Record<string, LayerRecord> };
type Props = {
  embedded?: boolean;
  onDesignSaved?: () => void;
  kind: Kind;
  id: string;
  doc: LibraryDoc;
  pendingChange: (v: boolean) => void;
  leave: (tab: string) => void;
  saveContent: (next: LibraryDoc, publish: boolean) => Promise<void>;
};
const panels = [
  ["הוספה", Plus],
  ["מבנה", Layers],
  ["תוכן", FileText],
  ["אלמנט", Settings2],
  ["עמוד", FileText],
] as const;
const names: Record<string, string> = {
  "card:article": "כרטיס מאמר",
  "card:related-trek": "כרטיס טרק קשור",
  "card:trek": "כרטיס טרק בארכיון",
  "card:experience": "כרטיס חוויה",
  "card:destination": "כרטיס יעד",
  "card:destination-menu-link": "כרטיס יעד בתפריט",
  "card:trek-link": "קישור לטרק",
  "part:footer": "פוטר האתר",
  "part:header": "ראש האתר",
  "part:menu": "התפריט הראשי",
  "template:trek": "תבנית הטרקים",
  "template:experience": "תבנית החוויות",
  "template:article": "תבנית המאמרים",
  "template:destination": "תבנית היעדים",
};
function scopeName(s: string) {
  return names[s] ?? (s.startsWith("card:") ? "תבנית הכרטיס" : "העמוד הזה");
}
export function VisualEditor(props: Props) {
  const [bundle, setBundle] = useState<Bundle | null>(null),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    setError("");
    designRequest<Bundle>(
      "site-doc",
      { kind: props.kind, id: props.id, doc: props.doc, visual: true },
      ctl.signal,
    )
      .then((result) => {
        if (!ctl.signal.aborted) setBundle(result);
      })
      .catch((e) => {
        if (!ctl.signal.aborted) setError(e.message);
      });
    return () => ctl.abort();
  }, [props.id, props.doc, props.kind, attempt]);
  if (!bundle)
    return (
      <div className="ops-panel" role="status">
        {error || "טוענים את העמוד לעורך…"}{" "}
        {error && <button onClick={() => retry((n) => n + 1)}>לנסות שוב</button>}
      </div>
    );
  return <Workspace {...props} bundle={bundle} />;
}
function Workspace({
  embedded = false,
  onDesignSaved,
  kind,
  id,
  doc,
  bundle,
  pendingChange,
  leave,
  saveContent,
}: Props & { bundle: Bundle }) {
  const [designPending, setDesignPending] = useState(false),
    [contentPending, setBoundPending] = useState(false),
    [savingParts, setSavingParts] = useState(false),
    [uploads, setUploads] = useState(0);
  const boundPending = contentPending || savingParts || uploads > 0;
  const uploadActivity = useCallback((delta: number) => setUploads((n) => n + delta), []);
  const [editedDoc, editDoc] = useState(doc),
    [contentNote, notifyContent] = useState(""),
    [part, openPart] = useState("");
  useEffect(() => {
    editDoc(doc);
  }, [doc]);
  const partsDirty = editedDoc !== doc;
  async function persistParts(publish: boolean) {
    if (boundPending || (publish && !window.confirm("לפרסם את תוכן העמוד?"))) return;
    setSavingParts(true);
    try {
      await saveContent(editedDoc, publish);
      notifyContent(publish ? "תוכן העמוד פורסם" : "טיוטת התוכן נשמרה");
    } catch (error) {
      notifyContent(error instanceof Error ? error.message : "השמירה נכשלה. השינויים עדיין בעורך.");
    } finally {
      setSavingParts(false);
    }
  }
  const [previewDoc, setPreviewDoc] = useState<SiteDocument | null>(null);
  useEffect(() => {
    if (!partsDirty) {
      setPreviewDoc(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      designRequest<Bundle>(
        "site-doc",
        { id, kind, doc: editedDoc, visual: true },
        controller.signal,
      )
        .then((result) => {
          if (!controller.signal.aborted) setPreviewDoc(result.document);
        })
        .catch(() => {
          if (!controller.signal.aborted)
            notifyContent("התצוגה המקדימה לא התעדכנה. השינויים עדיין בעורך.");
        });
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [partsDirty, id, kind, editedDoc]);
  const baseDocument = (partsDirty && previewDoc) || bundle.document;
  useEffect(() => {
    pendingChange(designPending || boundPending || partsDirty);
    return () => pendingChange(false);
  }, [designPending, boundPending, pendingChange, partsDirty]);
  const session = useVisualSession(id, bundle.records, setDesignPending, onDesignSaved),
    pageScope = "page:" + id;
  const [scope, setScope] = useState(pageScope),
    [selected, select] = useState<string | null>(null),
    [tab, setTab] = useState<string>("הוספה"),
    [stageId, pickStage] = useState(doc.stages[0]?.id ?? ""),
    [device, setDevice] = useState(1440),
    [publish, setPublish] = useState(false);
  const [impactPages, setImpact] = useState<{ path: string; title: string }[] | null>(null),
    [impactError, setImpactError] = useState(false);
  useEffect(() => {
    if (!publish) return;
    const ctl = new AbortController();
    setImpact(null);
    setImpactError(false);
    designRequest<{ path: string; title: string }[]>("visual-impact", { id, scope }, ctl.signal)
      .then((v) => {
        if (!ctl.signal.aborted) setImpact(v);
      })
      .catch(() => {
        if (!ctl.signal.aborted) setImpactError(true);
      });
    return () => ctl.abort();
  }, [publish, id, scope]);
  const frame = useRef<HTMLIFrameElement>(null),
    workspace = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = workspace.current?.querySelector<HTMLElement>(".ve-inspector");
    if (!panel) return;
    const row =
      tab === "תוכן" && part === "trekDays" && stageId
        ? panel.querySelector<HTMLElement>('.stage-row[data-current="true"]')
        : null;
    if (!row) {
      panel.scrollTop = 0;
      return;
    }
    if (getComputedStyle(panel).overflowY === "visible") {
      const bar = workspace.current?.querySelector<HTMLElement>(".ve-top");
      row.style.scrollMarginTop = (bar?.offsetHeight ?? 0) + 12 + "px";
      row.scrollIntoView({ block: "start", behavior: "instant" });
      return;
    }
    const tabs = panel.querySelector<HTMLElement>(".ve-tabs");
    const top = panel.getBoundingClientRect().top + (tabs?.offsetHeight ?? 0) + 12;
    const delta = row.getBoundingClientRect().top - top;
    if (delta < 0 || delta > panel.clientHeight * 0.34) panel.scrollTop += delta;
  }, [stageId, tab, part]);
  const record = session.records[scope]!,
    ops = session.local[scope] ?? record.draft,
    history = session.history[scope];
  const layers = useMemo(
    () =>
      normalizeLayers(
        Object.fromEntries(
          Object.entries(session.records).map(([k, r]) => [k, k === scope ? ops : r.published]),
        ),
      ),
    [ops, scope, session.records],
  );
  const scene = useMemo(
    () => visualScene(baseDocument, id, kind, layers, true),
    [baseDocument, id, kind, layers],
  );
  const rootId = Object.values(scene.nodes).find((n) => n.tag === "main")?.id;
  const chosen = selected ? scene.nodes[selected] : undefined;
  const node =
    chosen ??
    Object.values(scene.nodes).find((n) => n.addresses[scope] && n.parent === null) ??
    (rootId ? scene.nodes[rootId] : undefined);
  const images = useMemo(() => {
    const seen = new Map<string, { src: string; alt: string }>();
    Object.values(scene.nodes)
      .filter((n) => n.tag === "img")
      .forEach((n) => {
        const src = n.attributes["src"];
        if (src) seen.set(src, { src, alt: n.attributes["alt"] || "" });
      });
    return [...seen.values()];
  }, [scene]);
  useEffect(() => {
    const modal = publish
      ? workspace.current?.querySelector<HTMLElement>(".ve-dialog")
      : !embedded
        ? workspace.current
        : null;
    if (!modal) return;
    const background: HTMLElement[] = [];
    for (
      let node: HTMLElement | null = modal;
      node?.parentElement && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of node.parentElement.children) {
        if (sibling instanceof HTMLElement && sibling !== node && !sibling.inert) {
          sibling.inert = true;
          background.push(sibling);
        }
      }
    }
    return () => {
      for (const sibling of background) sibling.inert = false;
    };
  }, [embedded, publish]);
  useEffect(() => {
    if (embedded) return;
    const opener = document.activeElement;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    workspace.current?.focus();
    return () => {
      document.body.style.overflow = before;
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected)
        opener.focus();
      else document.querySelector<HTMLButtonElement>(".library-tabs [aria-pressed=true]")?.focus();
    };
  }, [embedded]);
  const selectNode = useCallback(
    (key: string) => {
      let pick = scene.nodes[key];
      if (!pick || boundPending) return;
      let ancestor = pick.parent;
      while (ancestor) {
        const parent = scene.nodes[ancestor]!;
        if (parent.tag === "h1" || parent.binding === "summary") {
          pick = parent;
          key = parent.id;
          break;
        }
        ancestor = parent.parent;
      }
      const keys = Object.keys(pick.addresses);
      select(key);
      let hit = scene.nodes[key];
      let group: string | undefined;
      while (hit && !group) {
        group =
          hit.attributes["data-content-control"] ||
          hit.attributes["data-editor-photo"] ||
          (hit.tag === "form"
            ? "form"
            : hit.attributes["class"]?.split(" ").includes("site-faq")
              ? "faq"
              : undefined);
        hit = hit.parent ? scene.nodes[hit.parent] : undefined;
      }
      if (group && keys.includes(pageScope)) {
        openPart(group);
        setTab("תוכן");
      } else setTab("אלמנט");
      if (!keys.includes(scope)) setScope(keys[0]!);
    },
    [scene, scope, pageScope, boundPending],
  );
  function chooseScope(next: string) {
    if (boundPending) return;
    setScope(next);
    if (node && !node.addresses[next])
      select(Object.values(scene.nodes).find((n) => n.addresses[next])?.id ?? null);
  }
  const added = useRef<string | null>(null);
  const [menu, setMenu] = useState<MenuPoint | null>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const [clip, setClip] = useState<{
    scope: string;
    prefix: VisualOp[];
    capture: Extract<VisualOp, { op: "copy" }>;
    tag: string;
  } | null>(null);
  const [clipboardNote, setClipboardNote] = useState("");
  const dismissMenu = useCallback(() => setMenu(null), []);
  const closeMenu = useCallback(() => {
    setMenu(null);
    menuTrigger.current?.focus({ preventScroll: true });
  }, []);
  const openMenu = (key: string, x: number, y: number) => {
    const pick = scene.nodes[key];
    if (!pick || boundPending || session.busy) return;
    if (!pick.addresses[scope]) setScope(Object.keys(pick.addresses)[0]!);
    select(key);
    setMenu({ id: key, x, y });
  };
  const menuNode = menu ? scene.nodes[menu.id] : undefined;
  const menuTarget = menuNode?.addresses[scope];
  let region = menuNode?.parent ? scene.nodes[menuNode.parent] : undefined;
  while (region && !["section", "article"].includes(region.tag))
    region = region.parent ? scene.nodes[region.parent] : undefined;
  const captured =
    clip?.scope === scope &&
    ops.some((op) => op.op === "copy" && op.detached && op.seed === clip.capture.seed);
  const matchesPrefix =
    clip?.scope === scope &&
    clip.prefix.length <= ops.length &&
    clip.prefix.every((op, i) => op === ops[i] || JSON.stringify(op) === JSON.stringify(ops[i]));
  const boundary = matchesPrefix && !captured ? clip!.prefix.length : 0;
  const canPaste = !!clip && (captured || matchesPrefix) && !!menuTarget;
  const parentNode = menuNode?.parent ? scene.nodes[menuNode.parent] : undefined;
  const accepts = (parent?: PickNode) =>
    !!clip &&
    !!parent &&
    (["ul", "ol"].includes(parent.tag)
      ? clip.tag === "li"
      : parent.canInsert &&
        clip.tag !== "li" &&
        !["figcaption", "legend", "option", "source", "tr", "td", "th"].includes(clip.tag));
  function menuAction(command: MenuCommand) {
    if (!menuNode || !menuTarget || boundPending || session.busy) return;
    if (command === "region" && region && menu) {
      openMenu(region.id, menu.x, menu.y);
      return;
    }
    closeMenu();
    if (command === "copy" && menuNode.canArrange) {
      setClip({
        scope,
        prefix: ops,
        tag: menuNode.tag,
        capture: { op: "copy", target: menuTarget, seed: crypto.randomUUID(), detached: true },
      });
      setClipboardNote("הועתק: " + menuNode.name);
    } else if (command === "duplicate" && menuNode.canArrange) {
      edit({ op: "copy", target: menuTarget, seed: crypto.randomUUID() });
    } else if (command === "remove" && menuNode.canArrange) {
      edit({ op: "remove", target: menuTarget });
      select(menuNode.parent);
    } else if (
      (command === "inside" || command === "after") &&
      clip &&
      canPaste &&
      accepts(command === "inside" ? menuNode : parentNode)
    ) {
      const seed = crypto.randomUUID();
      added.current = seed;
      session.edit(
        scope,
        {
          op: "insert",
          target: menuTarget,
          seed,
          snapshot: clip.capture.seed,
          kind: clip.tag === "section" || clip.tag === "article" ? "section" : "container",
          place: command,
        },
        boundary,
        captured ? undefined : clip.capture,
      );
      setClipboardNote("העותק הודבק");
    }
  }
  useEffect(() => {
    if (!added.current) return;
    const created = Object.values(scene.nodes).find(
      (n) => n.attributes["data-ve-created"] === added.current,
    );
    if (created) {
      added.current = null;
      select(created.id);
      setTab("אלמנט");
      frame.current?.contentDocument
        ?.querySelector('[data-ve-id="' + created.id + '"]')
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [scene]);
  const edit = (op: VisualOp) => {
    if (contentPending) return;
    if (op.op === "copy" || op.op === "insert") added.current = op.seed;
    session.edit(scope, op, boundary);
  };
  const gallery = node?.galleryOwner ? scene.nodes[node.galleryOwner] : undefined;
  const target = node?.addresses[scope];
  function dropElement(item: DragItem, id: string, place: Placement) {
    const dest = scene.nodes[id],
      to = dest?.addresses[scope];
    if (!dest || !to || boundPending) return;
    if (!dest.parent && place !== "inside") place = "inside";
    if ("node" in item) {
      const source = scene.nodes[item.node];
      if (
        !source?.canMove ||
        !source.addresses[scope] ||
        isDescendant(dest, source.id, scene.nodes)
      )
        return;
      edit({ op: "move", target: source.addresses[scope]!, to, by: place });
      select(source.id);
    } else
      edit({
        op: "insert",
        target: to,
        seed: crypto.randomUUID(),
        kind: item.kind,
        place,
        ...(item.source ? { source: item.source } : {}),
      });
  }
  const patch = (p: VisualPatch) => {
    if (target) edit({ op: "edit", target, patch: p });
  };
  function treePick(key: string) {
    selectNode(key);
    setTab("מבנה");
    frame.current?.contentDocument
      ?.querySelector('[data-ve-id="' + key + '"]')
      ?.scrollIntoView({ block: "center", behavior: "instant" });
  }
  const impact =
    scope === pageScope
      ? doc.title
      : scope.startsWith("part:")
        ? "כל עמודי האתר שמשתמשים בחלק הזה"
        : scope.startsWith("card:")
          ? "כל המקומות שמציגים את סוג הכרטיס הזה"
          : scopeName(scope) + " וכל הפריטים שמשתמשים בה";
  useEffect(() => {
    const root = workspace.current;
    if (!root) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && publish) {
        e.preventDefault();
        closePublish();
        return;
      }
      if (e.key === "Escape" && !embedded && !e.defaultPrevented) {
        root.querySelector<HTMLButtonElement>(".ve-exit:not(:disabled)")?.click();
        return;
      }
      if (e.key !== "Tab" || (embedded && !publish)) return;
      const region = publish ? (root.querySelector(".ve-dialog") ?? root) : root;
      const controls = Array.from(
        region.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea,[contenteditable="true"],summary,iframe',
        ),
      ).filter((el) => el.getClientRects().length > 0);
      const first = controls[0],
        last = controls.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [publish, embedded]);
  function closePublish() {
    setPublish(false);
    requestAnimationFrame(() => {
      const trigger =
        workspace.current?.querySelector<HTMLButtonElement>(".ve-exit:not(:disabled)");
      const publishButton = workspace.current?.querySelector<HTMLButtonElement>(
        ".ve-top .ve-publish:not(:disabled)",
      );
      (publishButton ?? trigger ?? workspace.current)?.focus();
    });
  }
  function leaveEditor(tab: string) {
    if (
      !session.pending &&
      !boundPending &&
      (!partsDirty || window.confirm("לצאת בלי לשמור את שינויי התוכן?"))
    )
      leave(tab);
  }
  return (
    <DragContext.Provider value={dropElement}>
      <div
        role={embedded ? "region" : "dialog"}
        aria-modal={embedded ? undefined : true}
        className={"ve-workspace" + (embedded ? " ve-inline" : "")}
        ref={workspace}
        tabIndex={-1}
        dir="rtl"
        aria-label="עורך ויזואלי"
      >
        <header className="ve-top">
          <button
            type="button"
            className="ve-exit"
            disabled={session.pending || boundPending}
            onClick={() => leaveEditor("תצוגה מקדימה")}
            aria-label="חזרה לניהול הפריט"
          >
            <ArrowRight size={19} />
          </button>
          <img src={logoUrl} alt="השביל הזה" />
          <div className="ve-title">
            <span>עורך ויזואלי</span>
            <h2>{doc.title}</h2>
          </div>
          <div className="ve-devices" role="group" aria-label="רוחב משטח העריכה">
            {(
              [
                [1440, Monitor, "מחשב"],
                [1024, Tablet, "טאבלט"],
                [390, Smartphone, "נייד"],
              ] as const
            ).map(([w, Icon, label]) => (
              <button
                type="button"
                key={w}
                aria-label={label}
                title={label + " · " + w}
                aria-pressed={device === w}
                onClick={() => setDevice(w)}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
          <div className="ve-actions">
            <button
              title="ביטול פעולה"
              aria-label="ביטול פעולה"
              disabled={!history?.past.length || session.busy}
              onClick={() => session.travel(scope, true)}
            >
              <Undo2 size={18} />
            </button>
            <button
              title="ביצוע מחדש"
              aria-label="ביצוע מחדש"
              disabled={!history?.future.length || session.busy}
              onClick={() => session.travel(scope, false)}
            >
              <Redo2 size={18} />
            </button>
            <button
              className="ve-save"
              title={tab === "תוכן" ? "שמירת טיוטת התוכן" : "שמירת טיוטת העיצוב"}
              disabled={
                tab === "תוכן" ? boundPending || !partsDirty : !session.local[scope] || session.busy
              }
              onClick={() =>
                tab === "תוכן" ? void persistParts(false) : void session.send("draft", scope)
              }
            >
              שמירת טיוטה
            </button>
            <button
              className="ve-publish"
              title={tab === "תוכן" ? "פרסום תוכן העמוד" : "פרסום העיצוב"}
              disabled={
                boundPending ||
                session.busy ||
                (tab !== "תוכן" && !session.local[scope] && record.revision === (record.live ?? 0))
              }
              onClick={() => (tab === "תוכן" ? void persistParts(true) : setPublish(true))}
            >
              פרסום
            </button>
          </div>
        </header>
        <div className="ve-layout">
          <aside className="ve-inspector">
            <div className="ve-tabs" role="group" aria-label="כלי עריכה">
              {panels.map(([label, Icon]) => (
                <button
                  disabled={boundPending}
                  key={label}
                  aria-pressed={tab === label}
                  onClick={() => setTab(label)}
                >
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </div>
            <div className="ve-panel">
              <label className="ve-scope">
                <Layers size={15} /> היקף העריכה
                <select
                  aria-label="היקף העריכה"
                  disabled={boundPending}
                  value={scope}
                  onChange={(e) => chooseScope(e.target.value)}
                >
                  {Object.keys(session.records)
                    .filter((k) => Object.values(scene.nodes).some((n) => n.addresses[k]))
                    .map((k) => (
                      <option key={k} value={k}>
                        {scopeName(k)}
                      </option>
                    ))}
                </select>
              </label>
              {tab === "תוכן" && (
                <>
                  <h3>תוכן העמוד</h3>
                  {kind === "trek" && (
                    <>
                      <div className="ve-filters">
                        {Object.entries({
                          trekFacts: "נתוני המסלול",
                          trekDays: "ימי המסלול",
                          other: "שאר התוכן",
                        }).map(([k, label]) => (
                          <button
                            key={k}
                            aria-pressed={
                              k === (part === "trekFacts" || part === "trekDays" ? part : "other")
                            }
                            onClick={() => openPart(k)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {part === "trekDays" && editedDoc.stages.length > 0 && (
                        <label>
                          בחירת יום להצגה
                          <select value={stageId} onChange={(e) => pickStage(e.target.value)}>
                            <option value="">בחירת יום</option>
                            {editedDoc.stages.map((s, i) => (
                              <option key={s.id} value={s.id}>
                                יום {i + 1} · {s.start} ← {s.end}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      {(part === "trekFacts" || part === "trekDays") && (
                        <ContentFields
                          kind={kind}
                          doc={editedDoc}
                          activity={uploadActivity}
                          change={editDoc}
                          detailsOnly
                          stageId={stageId}
                          pickStage={pickStage}
                          trekPanel={part}
                        />
                      )}
                    </>
                  )}
                  {!(kind === "trek" && (part === "trekFacts" || part === "trekDays")) && (
                    <>
                      <ContentFields
                        kind={kind}
                        doc={editedDoc}
                        change={editDoc}
                        activity={uploadActivity}
                        chaptersOnly
                      />
                      <PageParts
                        id={id}
                        kind={kind}
                        doc={editedDoc}
                        section={part}
                        activity={uploadActivity}
                        change={(presentation) => editDoc({ ...editedDoc, presentation })}
                      />
                    </>
                  )}
                  <div className="ve-tool-group">
                    <button
                      disabled={!partsDirty || boundPending}
                      onClick={() => void persistParts(false)}
                    >
                      שמירת תוכן כטיוטה
                    </button>
                    <button disabled={boundPending} onClick={() => void persistParts(true)}>
                      פרסום תוכן העמוד
                    </button>
                  </div>
                  <small role="status">{contentNote}</small>
                </>
              )}
              {tab === "מבנה" && (
                <>
                  <h3>מבנה העמוד</h3>
                  <div
                    className="ve-tree"
                    onContextMenu={(e) => {
                      const row = (e.target as Element).closest<HTMLElement>("[data-layer-id]");
                      if (row) {
                        e.preventDefault();
                        openMenu(row.dataset["layerId"]!, e.clientX, e.clientY);
                      }
                    }}
                  >
                    {scene.roots.map((k) => (
                      <Tree key={k} scene={scene} id={k} choose={treePick} selected={node?.id} />
                    ))}
                  </div>
                  {node && target && (
                    <Structure
                      scene={scene}
                      scope={scope}
                      node={node}
                      patch={patch}
                      action={(op) => {
                        edit(op);
                        if (op.op === "remove") {
                          select(null);
                          setTab("מבנה");
                        }
                      }}
                      target={target}
                    />
                  )}
                </>
              )}
              {tab === "הוספה" && node && (
                <Library
                  scene={scene}
                  scope={scope}
                  node={node}
                  frame={frame}
                  insert={(op) => {
                    edit(op);
                    const seed = op.op === "insert" ? op.seed : "";
                    if (seed) setTab("מבנה");
                  }}
                />
              )}
              {tab === "אלמנט" && node && target && (
                <>
                  {scope === pageScope && (node.tag === "h1" || node.binding === "summary") && (
                    <BoundField
                      key={node.id}
                      doc={editedDoc}
                      field={node.tag === "h1" ? "title" : "summary"}
                      pending={setBoundPending}
                      save={saveContent}
                    />
                  )}
                  <ElementPanel
                    node={node}
                    scope={scope}
                    ops={ops}
                    device={device}
                    patch={patch}
                    images={images}
                    activity={uploadActivity}
                    content={() => leaveEditor("תוכן")}
                  />
                  {scope === pageScope && (
                    <button
                      type="button"
                      className="ve-link"
                      onClick={() => {
                        openPart(
                          node.attributes["data-content-control"] ||
                            node.attributes["data-editor-photo"] ||
                            (node.tag === "form" ? "form" : node.tag === "img" ? "cover" : "faq"),
                        );
                        setTab("תוכן");
                      }}
                    >
                      תמונה ראשית, גלריה, שאלות וטפסים
                    </button>
                  )}
                  {scope === pageScope && gallery?.slides && (
                    <SlideControls
                      activity={uploadActivity}
                      slides={gallery.slides}
                      save={(value) =>
                        edit({
                          op: "edit",
                          target: gallery.addresses[scope]!,
                          patch: { field: "slides", value },
                        })
                      }
                    />
                  )}
                  <Structure
                    scene={scene}
                    scope={scope}
                    node={node}
                    target={target}
                    patch={patch}
                    action={(op) => {
                      edit(op);
                      if (op.op === "remove") {
                        select(null);
                        setTab("מבנה");
                      }
                    }}
                  />
                </>
              )}
              {tab === "עמוד" && (
                <>
                  <h3>הגדרות העמוד</h3>
                  <dl className="ve-data">
                    <dt>כותרת</dt>
                    <dd>{doc.title}</dd>
                    <dt>כתובת</dt>
                    <dd dir="ltr">{doc.path}</dd>
                    <dt>תבנית</dt>
                    <dd>{bundle.document.template}</dd>
                  </dl>
                  <button
                    className="ve-link"
                    disabled={session.pending}
                    onClick={() => leaveEditor("תוכן")}
                  >
                    עריכת שם ותוכן העמוד
                  </button>
                  <button
                    className="ve-link"
                    disabled={session.pending}
                    onClick={() => leaveEditor("קידום ושיתוף")}
                  >
                    עריכת כתובת, SEO ושיתוף
                  </button>
                  <button
                    className="ve-link"
                    onClick={() => {
                      const main = scene.roots.find((k) => scene.nodes[k]?.tag === "main");
                      if (main) treePick(main);
                    }}
                  >
                    עיצוב רקע העמוד
                  </button>
                  <h4>חלקים משותפים</h4>
                  {rootId && (
                    <div className="ve-fields">
                      {(["header", "mobile", "footer"] as const).map((part) => {
                        const pageOps =
                          session.local[pageScope] ?? session.records[pageScope]!.draft;
                        const recent = pageOps
                          .slice()
                          .reverse()
                          .find(
                            (v) =>
                              v.op === "edit" &&
                              v.patch.field === "part" &&
                              v.patch.value.part === part,
                          );
                        const variant =
                          recent?.op === "edit" && recent.patch.field === "part"
                            ? recent.patch.value.variant
                            : "inherit";
                        return (
                          <label key={part}>
                            {
                              {
                                header: "כותרת עליונה בעמוד",
                                mobile: "תפריט נייד בעמוד",
                                footer: "פוטר בעמוד",
                              }[part]
                            }
                            <select
                              value={variant}
                              onChange={(e) => {
                                setScope(pageScope);
                                session.edit(
                                  pageScope,
                                  {
                                    op: "edit",
                                    target: scene.nodes[rootId]!.addresses[pageScope]!,
                                    patch: {
                                      field: "part",
                                      value: {
                                        part,
                                        variant: e.target.value as "inherit" | "compact" | "hidden",
                                      },
                                    },
                                  },
                                  pageScope === scope ? boundary : 0,
                                );
                              }}
                            >
                              <option value="inherit">עיצוב האתר</option>
                              <option value="compact">תצוגה מקוצרת</option>
                              <option value="hidden">מוסתר בעמוד הזה</option>
                            </select>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  {["part:header", "part:menu", "part:footer"].map((k) => (
                    <button
                      key={k}
                      className="ve-part"
                      onClick={() => {
                        chooseScope(k);
                        setTab("אלמנט");
                      }}
                    >
                      <PanelTop size={16} />
                      {scopeName(k)}
                      <ChevronLeft size={14} />
                    </button>
                  ))}
                  <h4>גרסאות עיצוב</h4>
                  {record.history.length ? (
                    record.history.map((h) => (
                      <div className="ve-version" key={h.revision}>
                        <span>
                          גרסה {h.revision} · {h.action === "publish" ? "פרסום" : "טיוטה"}
                        </span>
                        <button
                          disabled={
                            session.busy || session.pending || record.revision === h.revision
                          }
                          onClick={() => void session.send("restore", scope, h.revision)}
                        >
                          שחזור לטיוטה
                        </button>
                      </div>
                    ))
                  ) : (
                    <p>הגרסה הראשונה תופיע אחרי השמירה.</p>
                  )}
                </>
              )}
            </div>
          </aside>
          <section className="ve-stage">
            <div className="ve-stage-head">
              <span>
                <Eye size={16} /> תצוגת עריכה
              </span>
              <button
                ref={menuTrigger}
                className="ve-context-trigger"
                type="button"
                aria-haspopup="menu"
                aria-expanded={!!menu}
                disabled={!node || boundPending || session.busy}
                onClick={(e) => {
                  if (menu) {
                    closeMenu();
                    return;
                  }
                  const box = e.currentTarget.getBoundingClientRect();
                  if (node) openMenu(node.id, box.right, box.bottom);
                }}
              >
                <Layers size={15} />
                פעולות על הבחירה
              </button>
              <bdi>{device} px</bdi>
            </div>
            <VisualFrame
              stageId={stageId}
              onDay={(id) => {
                pickStage(id);
                openPart("trekDays");
                setTab("תוכן");
                setScope(pageScope);
              }}
              base={baseDocument}
              scene={scene}
              selected={node?.id ?? null}
              device={device}
              select={selectNode}
              openMenu={openMenu}
              dismissMenu={dismissMenu}
              frameRef={frame}
            />
            <div className="ve-status" role={session.error ? "alert" : "status"}>
              <span>
                <Check size={15} />
                {session.busy
                  ? "שומרים…"
                  : session.message ||
                    (record.revision === 0
                      ? "העיצוב הקיים באתר"
                      : record.live === record.revision
                        ? "גרסה מפורסמת"
                        : "טיוטה שמורה")}
              </span>
              <span>{clipboardNote || scopeName(scope)}</span>
            </div>
            {session.error && (
              <div className="ve-conflict">
                <button onClick={() => void session.send("draft", scope)}>ניסיון שמירה נוסף</button>
                <button onClick={() => void session.refresh(scope, true)}>
                  טעינת הגרסה העדכנית ושמירת העריכה שלי במסך
                </button>
                <button
                  onClick={() => {
                    if (window.confirm("לוותר על העריכה המקומית ולטעון את הגרסה השמורה?"))
                      void session.refresh(scope, false);
                  }}
                >
                  חזרה לגרסה השמורה
                </button>
              </div>
            )}
          </section>
        </div>
        {menu && menuNode && (
          <VisualContextMenu
            point={menu}
            title={menuNode.name}
            scope={scopeName(scope)}
            arrange={menuNode.canArrange && !!menuTarget}
            inside={!!canPaste && menuNode.canInsert && accepts(menuNode)}
            after={!!canPaste && accepts(parentNode)}
            region={!!region}
            run={menuAction}
            close={closeMenu}
          />
        )}
        {publish && (
          <div className="ve-shade">
            <section
              role="dialog"
              aria-modal="true"
              aria-label="פרסום העיצוב"
              className="ve-dialog"
            >
              <Globe size={24} />
              <h3>פרסום העיצוב</h3>
              <p>השינוי יחול על {impact}.</p>
              {impactPages ? (
                <details>
                  <summary>{impactPages.length} עמודים מחוברים</summary>
                  <ul>
                    {impactPages.map((p) => (
                      <li key={p.path}>{p.title}</li>
                    ))}
                  </ul>
                </details>
              ) : (
                <small role="status">
                  {impactError ? "רשימת העמודים לא נטענה" : "בודקים אילו עמודים מחוברים…"}
                </small>
              )}
              <div>
                <button autoFocus onClick={closePublish}>
                  חזרה לעריכה
                </button>
                <button
                  className="ve-publish"
                  onClick={() => {
                    closePublish();
                    void session.send("publish", scope);
                  }}
                >
                  אישור פרסום
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </DragContext.Provider>
  );
}
function BoundField({
  doc,
  field,
  pending,
  save,
}: {
  doc: LibraryDoc;
  field: "title" | "summary";
  pending: (v: boolean) => void;
  save: (d: LibraryDoc, publish: boolean) => Promise<void>;
}) {
  const [value, setValue] = useState(doc[field]),
    [working, setWorking] = useState(false),
    [message, setMessage] = useState(""),
    [confirm, setConfirm] = useState(false),
    [runs, setRuns] = useState(doc.summaryRich),
    dirty =
      value !== doc[field] ||
      (field === "summary" && JSON.stringify(runs) !== JSON.stringify(doc.summaryRich));
  useEffect(() => {
    pending(dirty || working);
    return () => pending(false);
  }, [dirty, working, pending]);
  async function apply(publish: boolean) {
    if (!value.trim()) return;
    setWorking(true);
    try {
      await save(
        { ...doc, [field]: value, ...(field === "summary" ? { summaryRich: runs } : {}) },
        publish,
      );
      setConfirm(false);
      setMessage(publish ? "תוכן הפריט פורסם" : "התוכן נשמר בטיוטת הפריט");
    } catch {
      setMessage("השמירה לא הושלמה. בדקו אם נשמרה גרסה חדשה לפני ניסיון נוסף.");
    } finally {
      setWorking(false);
    }
  }
  return (
    <div className="ve-bound">
      {field === "summary" ? (
        <ParagraphEditor
          label="פתיח הפריט"
          runs={storedRuns(value, runs) ?? [{ text: value }]}
          change={(v) => {
            setValue(textOf(v));
            setRuns(v);
            setMessage("");
          }}
        />
      ) : (
        <label>
          כותרת הפריט
          <textarea
            aria-label={field === "title" ? "כותרת הפריט" : "פתיח הפריט"}
            rows={3}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setMessage("");
            }}
          />
        </label>
      )}
      <div className="ve-tool-group">
        <button disabled={working || !dirty || !value.trim()} onClick={() => void apply(false)}>
          שמירת תוכן כטיוטה
        </button>
        <button disabled={working || !value.trim()} onClick={() => setConfirm(true)}>
          פרסום תוכן הפריט
        </button>
        {dirty && (
          <button
            onClick={() => {
              setValue(doc[field]);
              setRuns(doc.summaryRich);
            }}
          >
            ביטול
          </button>
        )}
      </div>
      {confirm && (
        <div>
          לפרסם את טיוטת התוכן של הפריט?
          <button onClick={() => void apply(true)}>אישור פרסום תוכן</button>
          <button onClick={() => setConfirm(false)}>חזרה</button>
        </div>
      )}
      <small role="status">{message}</small>
    </div>
  );
}
function Tree({
  scene,
  id,
  selected,
  choose,
}: {
  scene: Scene;
  id: string;
  selected: string | undefined;
  choose: (k: string) => void;
}) {
  const n = scene.nodes[id]!,
    main = n.tag === "main";
  const drop = useDropElement();
  const [open, setOpen] = useState(main);
  useEffect(() => {
    let at = selected;
    while (at) {
      const parent = scene.nodes[at]?.parent;
      if (parent === id) {
        setOpen(true);
        return;
      }
      at = parent ?? undefined;
    }
  }, [selected, scene, id]);
  return (
    <div className="ve-branch">
      <div
        data-layer-id={id}
        draggable={n.canMove}
        onDragStart={(e) => {
          writeDrag(e, { node: id });
          e.stopPropagation();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.dataset["drop"] = placement(
            n,
            e.currentTarget.getBoundingClientRect(),
            e.clientY,
          );
        }}
        onDragLeave={(e) => delete e.currentTarget.dataset["drop"]}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          delete e.currentTarget.dataset["drop"];
          const item = readDrag(e.dataTransfer);
          if (item)
            drop(item, id, placement(n, e.currentTarget.getBoundingClientRect(), e.clientY));
        }}
      >
        <button
          title={open ? "כיווץ" : "הרחבה"}
          aria-label={(open ? "כיווץ " : "הרחבת ") + n.name}
          disabled={!n.children.length}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown size={14} /> : <ChevronLeft size={14} />}
        </button>
        {n.canMove && (
          <button
            className="ve-touch-grip"
            type="button"
            aria-label={"גרירת " + n.name}
            title="גרירה"
            onPointerDown={(e) => touchDrag(e, { node: id }, scene, drop)}
          >
            <span aria-hidden="true">⠿</span>
          </button>
        )}
        <button aria-current={selected === id ? "true" : undefined} onClick={() => choose(id)}>
          {n.name}
          {n.name !== tagNames[n.tag] && <small>{tagNames[n.tag]}</small>}
        </button>
      </div>
      {open &&
        n.children.map((k) => (
          <Tree key={k} scene={scene} id={k} choose={choose} selected={selected} />
        ))}
    </div>
  );
}
function Structure({
  scene,
  scope,
  node,
  target,
  patch,
  action,
}: {
  scene: Scene;
  scope: string;
  node: PickNode;
  target: string;
  patch: (p: VisualPatch) => void;
  action: (o: VisualOp) => void;
}) {
  const drop = useDropElement(),
    [to, chooseTo] = useState(""),
    [where, put] = useState<Placement>("inside");
  const destinations = node.canMove
    ? Object.values(scene.nodes).filter(
        (d) =>
          d.addresses[scope] &&
          !isDescendant(d, node.id, scene.nodes) &&
          (where === "inside" ? d.canInsert : !!d.parent),
      )
    : [];
  return (
    <details className="ve-structure" key={node.id}>
      <summary>פעולות במבנה</summary>
      {node.canMove && (
        <div className="cms-meta">
          <label>
            מיקום ביחס ליעד
            <select
              value={where}
              onChange={(e) => {
                put(e.target.value as Placement);
                chooseTo("");
              }}
            >
              <option value="inside">בתוך האזור</option>
              <option value="before">לפני הרכיב</option>
              <option value="after">אחרי הרכיב</option>
            </select>
          </label>
          <label>
            יעד להעברה
            <select value={to} onChange={(e) => chooseTo(e.target.value)}>
              <option value="">בחירת יעד</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!to}
            onClick={() => {
              drop({ node: node.id }, to, where);
              chooseTo("");
            }}
          >
            העברת הרכיב
          </button>
        </div>
      )}
      <label>
        שם במבנה
        <input
          defaultValue={node.name}
          onBlur={(e) => {
            if (e.target.value !== node.name) patch({ field: "name", value: e.target.value });
          }}
        />
      </label>
      {node.canArrange && (
        <div className="ve-tool-group">
          {(
            [
              [ArrowUp, "הזזה למעלה", "up"],
              [ArrowDown, "הזזה למטה", "down"],
            ] as const
          ).map(([Icon, label, by]) => (
            <button key={by} title={label} onClick={() => action({ op: "move", target, by })}>
              <Icon size={15} />
              {label}
            </button>
          ))}
          <button onClick={() => action({ op: "copy", target, seed: crypto.randomUUID() })}>
            <Copy size={15} />
            שכפול
          </button>
          <button onClick={() => action({ op: "remove", target })}>
            <Trash2 size={15} />
            הסרה
          </button>
        </div>
      )}
    </details>
  );
}
const shelf = [
  ["paragraph", "פסקה", "אלמנטים"],
  ["heading", "כותרת", "אלמנטים"],
  ["link", "כפתור לשאלון", "אלמנטים"],
  ["image", "תמונה", "אלמנטים"],
  ["video", "וידאו", "אלמנטים"],
  ["list", "רשימה", "אלמנטים"],
  ["container", "קונטיינר", "אלמנטים"],
  ["card", "כרטיס תוכן", "קבוצות"],
  ["gallery", "גלריית תמונות", "קבוצות"],
  ["faq", "שאלות ותשובות", "קבוצות"],
  ["question", "שאלה ותשובה", "קבוצות"],
  ["menuGroup", "תת תפריט", "קבוצות"],
  ["menuLink", "קישור בתפריט", "אלמנטים"],
  ["videoSection", "סרטון עם כותרת", "אזורים"],
  ["photoSection", "תמונה וכיתוב", "אזורים"],
  ["gallerySection", "גלריית תמונות", "אזורים"],
  ["splitSection", "תמונה לצד טקסט", "אזורים"],
  ["actionSection", "הנעה לפעולה", "אזורים"],
  ["section", "אזור ריק", "אזורים"],
] as const;
function Miniature({ model, html, title }: { model: SiteDocument; html: string; title: string }) {
  const holder = useRef<HTMLSpanElement>(null),
    [visible, show] = useState(false);
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((i) => i.isIntersecting)) {
          show(true);
          observer.disconnect();
        }
      },
      { rootMargin: "50px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const source = useMemo(() => {
    if (!visible) return "";
    const head = model.root.children.find(
      (n): n is SiteElement => typeof n !== "string" && "tag" in n && n.tag === "head",
    );
    const links =
      head?.children
        .filter(
          (n): n is SiteElement =>
            typeof n !== "string" &&
            "tag" in n &&
            n.tag === "link" &&
            n.attributes["rel"] === "stylesheet",
        )
        .map((n) => renderFragment(model, n))
        .join("") ?? "";
    return (
      '<!doctype html><html dir="rtl" lang="he"><head><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src &apos;self&apos; https: data:; style-src &apos;self&apos; &apos;unsafe-inline&apos;; font-src &apos;self&apos; data:; form-action &apos;none&apos;">' +
      links +
      '<style>html,body{overflow:hidden!important}.ve-tiles{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important}.ve-preset{gap:10px!important}.ve-split{grid-template-columns:1fr 1fr!important}video{height:100px!important}body{margin:6px;background:#f7f7f1;pointer-events:none}img{max-height:95px;object-fit:cover}section{padding:2px!important}</style></head><body class="pilot site-public" inert>' +
      html +
      "</body></html>"
    );
  }, [model, html, visible]);
  return (
    <span className="ve-mini" ref={holder} aria-hidden="true">
      {visible && (
        <iframe title={title} tabIndex={-1} sandbox="allow-same-origin" srcDoc={source} />
      )}
    </span>
  );
}
function Library({
  scene,
  scope,
  node,
  insert,
  frame,
}: {
  scene: Scene;
  scope: string;
  node: PickNode;
  insert: (o: VisualOp) => void;
  frame: React.RefObject<HTMLIFrameElement | null>;
}) {
  const [query, search] = useState(""),
    [level, filter] = useState("אזורים");
  const drop = useDropElement();
  const target = node.addresses[scope];
  const container = node.canInsert,
    place = container ? "inside" : "after";
  const enabled = !!target && (container || node.canArrange);
  function add(kind: (typeof shelf)[number][0], category: string, source?: string) {
    let parent = node;
    if (category === "אזורים") {
      while (parent.parent && parent.tag !== "section" && parent.tag !== "main")
        parent = scene.nodes[parent.parent]!;
    }
    if (category !== "אזורים" && !parent.canInsert) {
      while (parent.parent && !scene.nodes[parent.parent]?.canInsert)
        parent = scene.nodes[parent.parent]!;
    }
    const inside =
      category === "אזורים" ? parent.tag === "main" || !parent.canArrange : parent.canInsert;
    const address = parent.addresses[scope];
    if (!address) return;
    insert({
      op: "insert",
      kind,
      target: address,
      seed: crypto.randomUUID(),
      place: inside ? "inside" : "after",
      ...(source ? { source } : {}),
    });
  }
  const seen = new Set<string>();
  const originals = Object.values(scene.nodes)
    .filter((n) => {
      if (
        !n.canArrange ||
        !n.addresses[scope] ||
        n.name === tagNames[n.tag] ||
        !n.name.includes(query)
      )
        return false;
      const group =
        n.tag === "section"
          ? "אזורים"
          : ["article", "figure", "details"].includes(n.tag)
            ? "קבוצות"
            : "אלמנטים";
      const signature = n.tag + "/" + (n.attributes["class"] ?? "");
      if (group !== level || seen.has(signature)) return false;
      seen.add(signature);
      return true;
    })
    .slice(0, 6);
  return (
    <>
      <h3>הוספה לעמוד</h3>
      <label className="ve-search">
        <Search size={16} />
        <input
          aria-label="חיפוש רכיב"
          placeholder="חיפוש רכיב"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="ve-filters">
        {["אזורים", "קבוצות", "אלמנטים"].map((k) => (
          <button key={k} aria-pressed={k === level} onClick={() => filter(k)}>
            {k}
          </button>
        ))}
      </div>
      <p>
        {enabled
          ? (container ? "יתווסף בתוך " : "יתווסף אחרי ") + node.name
          : "בחרו בעץ אזור או רכיב שאפשר להוסיף לידו."}
      </p>
      <div className="ve-shelf" data-presets={level === "אזורים"}>
        {shelf
          .filter(
            ([kind, label, l]) =>
              l === level &&
              label.includes(query) &&
              (!kind.startsWith("menu") || scope === "part:menu"),
          )
          .map(([kind, label]) => (
            <button
              draggable
              onDragStart={(e) => writeDrag(e, { kind })}
              onPointerDown={(e) => touchDrag(e, { kind }, scene, drop)}
              aria-disabled={!enabled}
              key={kind}
              onClick={() => enabled && add(kind, level)}
            >
              {level === "אזורים" ? (
                <span aria-hidden="true" className={"preset-sketch " + kind}>
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <Miniature
                  model={scene.doc}
                  title={label}
                  html={renderFragment(scene.doc, block(kind, "mini"))}
                />
              )}
              <span>
                <Plus size={13} />
                {label}
              </span>
            </button>
          ))}
      </div>
      {originals.length > 0 && (
        <>
          <h4>מתוך העמוד הזה</h4>
          <div className="ve-shelf">
            {originals.map((o) => (
              <button
                disabled={!enabled}
                key={o.id}
                draggable
                onDragStart={(e) => writeDrag(e, { kind: "container", source: o.addresses[scope] })}
                onClick={() => add("container", level, o.addresses[scope])}
              >
                <Miniature
                  model={scene.doc}
                  title={o.name}
                  html={
                    frame.current?.contentDocument?.querySelector('[data-ve-id="' + o.id + '"]')
                      ?.outerHTML ?? ""
                  }
                />
                {o.name}
                <small>{tagNames[o.tag]}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
