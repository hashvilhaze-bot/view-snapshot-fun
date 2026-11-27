import { useEffect, useState, useRef } from "react";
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
export function SitePreview({ kind, id, doc }: { kind: Kind; id: string | null; doc: LibraryDoc }) {
  const [result, setResult] = useState<Preview | null>(null),
    [error, setError] = useState(false),
    [attempt, retry] = useState(0),
    [device, setDevice] = useState(1440);
  useEffect(() => {
    const ctl = new AbortController();
    setError(false);
    setResult(null);
    (async () => {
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
      if (!ctl.signal.aborted) setResult(value);
    })().catch(() => {
      if (!ctl.signal.aborted) setError(true);
    });
    return () => ctl.abort();
  }, [doc, kind, id, attempt]);
  if (error)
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
        <h3>תצוגת העמוד</h3>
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
      <PreviewFrame html={result.html} device={device} />
      <details className="site-doc-outline">
        <summary>מבנה העמוד</summary>
        <ul>
          {result.outline.map((item) => (
            <Branch key={item.id} item={item} />
          ))}
        </ul>
      </details>
    </section>
  );
}
function PreviewFrame({ html, device }: { html: string; device: number }) {
  const host = useRef<HTMLDivElement>(null),
    [available, setAvailable] = useState(0);
  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver((entries) => {
      setAvailable(entries[0]!.contentRect.width);
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const scale = available ? Math.min(1, available / device) : 1;
  return (
    <div ref={host} className="site-doc-viewport">
      <div style={{ width: device * scale, height: (device === 390 ? 700 : 650) * scale }}>
        <iframe
          title="תצוגה מקדימה של הטיוטה"
          sandbox="allow-same-origin"
          srcDoc={html}
          style={{
            width: device,
            height: device === 390 ? 700 : 650,
            transform: "scale(" + scale + ")",
          }}
        />
      </div>
    </div>
  );
}
