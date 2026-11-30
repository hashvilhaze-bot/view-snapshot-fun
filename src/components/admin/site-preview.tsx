import { useEffect, useState, useRef, useLayoutEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Kind, LibraryDoc } from "@/lib/library";
import type { OutlineItem, SitePreview as Preview } from "@/lib/site-document";
function Branch({ item, open = false }: { item: OutlineItem; open?: boolean }) {
  return (
    <li>
      {item.children.length ? (
        <details open={open}>
          <summary>{item.label}</summary>
          <ul>
            {item.children.map((child) => (
              <Branch key={child.id} item={child} />
            ))}
          </ul>
        </details>
      ) : (
        <span>{item.label}</span>
      )}
    </li>
  );
}
export function SitePreview({
  kind,
  id,
  doc,
  live = false,
  designRevision,
  anchor,
  onFieldOrder,
}: {
  kind: Kind;
  id: string | null;
  doc: LibraryDoc;
  live?: boolean;
  designRevision?: number;
  anchor?: string | undefined;
  onFieldOrder?: ((fields: string[]) => void) | undefined;
}) {
  const [result, setResult] = useState<Preview | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false),
    [attempt, retry] = useState(0),
    [device, setDevice] = useState(1440);
  useEffect(() => {
    const ctl = new AbortController();
    setError(false);
    setLoading(true);
    const timer = window.setTimeout(
      () => {
        void (async () => {
          const { data } = await supabase.auth.getSession();
          if (!data.session) throw Error();
          const r = await fetch("/api/admin/site-doc", {
            method: "POST",
            cache: "no-store",
            signal: ctl.signal,
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + data.session.access_token,
            },
            body: JSON.stringify({ kind, id, doc }),
          });
          if (!r.ok) throw Error();
          const value: Preview = await r.json();
          if (!ctl.signal.aborted) {
            setResult(value);
            setLoading(false);
          }
        })().catch(() => {
          if (!ctl.signal.aborted) {
            setError(true);
            setLoading(false);
          }
        });
      },
      live ? 380 : 0,
    );
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [doc, kind, id, attempt, live, designRevision]);
  if (error && !result)
    return (
      <div role="alert">
        לא הצלחנו לטעון את התצוגה.{" "}
        <button type="button" onClick={() => retry((n) => n + 1)}>
          לנסות שוב
        </button>
      </div>
    );
  if (!result) return <p role="status">טוענים את התצוגה המקדימה…</p>;
  return (
    <section className="site-doc-preview">
      <header>
        <h3>{live ? "תצוגה חיה" : "תצוגת העמוד"}</h3>
        <div role="group" aria-label="רוחב התצוגה">
          {[
            [1440, "מחשב"],
            [1024, "טאבלט"],
            [390, "נייד"],
          ].map(([width, label]) => (
            <button
              type="button"
              key={width}
              aria-pressed={device === width}
              onClick={() => setDevice(Number(width))}
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      {live && (
        <small role="status">
          {error ? (
            <>
              עדכון התצוגה נכשל.{" "}
              <button type="button" onClick={() => retry((n) => n + 1)}>
                ניסיון נוסף
              </button>
            </>
          ) : loading ? (
            "מעדכנים את התצוגה…"
          ) : (
            "התצוגה מעודכנת"
          )}
        </small>
      )}
      <PreviewFrame
        html={result.html}
        device={device}
        live={live}
        anchor={anchor}
        onFieldOrder={onFieldOrder}
      />
      {!live && (
        <details className="site-doc-outline">
          <summary>מבנה העמוד</summary>
          <ul>
            {result.outline.map((item) => (
              <Branch key={item.id} item={item} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
function PreviewFrame({
  html,
  device,
  live,
  anchor,
  onFieldOrder,
}: {
  html: string;
  device: number;
  live: boolean;
  anchor?: string | undefined;
  onFieldOrder?: ((fields: string[]) => void) | undefined;
}) {
  const host = useRef<HTMLDivElement>(null),
    [available, setAvailable] = useState(0),
    [height, setHeight] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null),
    offset = useRef(0),
    lastAnchor = useRef("");
  const followAnchor = useCallback(() => {
    const win = frame.current?.contentWindow;
    if (!win || !anchor || anchor === lastAnchor.current) return;
    const target =
      anchor === "@hero"
        ? win.document.querySelector("main h1")
        : anchor.startsWith("@trek:")
          ? win.document.querySelector('[data-trek-field="' + CSS.escape(anchor.slice(6)) + '"]')
          : win.document.getElementById(anchor);
    if (target) {
      lastAnchor.current = anchor;
      const header =
        win.document.querySelector("header.site-header")?.getBoundingClientRect().height ?? 0;
      const top =
        anchor === "@hero" ? 0 : win.scrollY + target.getBoundingClientRect().top - header - 16;
      win.scrollTo({ top, behavior: "instant" });
    }
  }, [anchor]);
  useEffect(followAnchor, [followAnchor]);
  useLayoutEffect(() => {
    const f = frame.current;
    if (!f) return;
    offset.current = f.contentWindow?.scrollY ?? 0;
    f.srcdoc = html;
  }, [html]);
  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver((entries) => {
      setAvailable(entries[0]!.contentRect.width);
      setHeight(entries[0]!.contentRect.height);
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const scale = available ? Math.min(1, available / device) : 1;
  const innerHeight = live && height ? height / scale : device === 390 ? 700 : 650;
  return (
    <div ref={host} className={"site-doc-viewport" + (live ? " live-viewport" : "")}>
      <div style={{ width: device * scale, height: innerHeight * scale }}>
        <iframe
          title="תצוגה מקדימה של הטיוטה"
          sandbox="allow-same-origin"
          ref={frame}
          onLoad={() => {
            const doc = frame.current?.contentDocument;
            if (doc && onFieldOrder) {
              onFieldOrder(
                Array.from(
                  doc.querySelectorAll<HTMLElement>("main [data-trek-field]"),
                  (field) => field.dataset["trekField"]!,
                ),
              );
            }
            frame.current?.contentWindow?.scrollTo({ top: offset.current, behavior: "instant" });
            followAnchor();
          }}
          style={{
            width: device,
            height: innerHeight,
            transform: "scale(" + scale + ")",
          }}
        />
      </div>
    </div>
  );
}
