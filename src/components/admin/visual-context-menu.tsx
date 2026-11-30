import { useLayoutEffect, useRef } from "react";
import { Clipboard, ClipboardPaste, Copy, Layers, Trash2 } from "lucide-react";

export type MenuPoint = { id: string; x: number; y: number };
export type MenuCommand = "duplicate" | "copy" | "inside" | "after" | "remove" | "region";

export function VisualContextMenu({
  point,
  title,
  scope,
  arrange,
  inside,
  after,
  region,
  run,
  close,
}: {
  point: MenuPoint;
  title: string;
  scope: string;
  arrange: boolean;
  inside: boolean;
  after: boolean;
  region: boolean;
  run: (command: MenuCommand) => void;
  close: () => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = menu.current!;
    const position = () => {
      const b = el.getBoundingClientRect();
      el.style.left =
        Math.max(8, Math.min(point.x - b.width, window.innerWidth - b.width - 8)) + "px";
      el.style.top = Math.max(8, Math.min(point.y, window.innerHeight - b.height - 8)) + "px";
    };
    position();
    (el.querySelector<HTMLElement>("button:not(:disabled)") ?? el).focus({ preventScroll: true });
    const outside = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("resize", position);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("resize", position);
    };
  }, [point, close]);
  const commands = [
    ["duplicate", "שכפול", Copy, arrange],
    ["copy", "העתקה", Clipboard, arrange],
    ["after", "הדבקה אחרי הרכיב", ClipboardPaste, after],
    ["inside", "הדבקה בתוך האזור", ClipboardPaste, inside],
    ["remove", "מחיקה", Trash2, arrange],
    ...(region ? [["region", "פעולות על האזור העוטף", Layers, true] as const] : []),
  ] as const;
  return (
    <div
      ref={menu}
      className="ve-context-menu"
      dir="rtl"
      role="menu"
      aria-label={"פעולות על " + title}
      tabIndex={-1}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Tab") {
          e.preventDefault();
          e.stopPropagation();
          close();
          return;
        }
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const items = Array.from(
          menu.current!.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
        );
        if (!items.length) return;
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? items.length - 1
              : (index + (e.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
        items[next]?.focus();
      }}
    >
      <div className="ve-context-caption">
        {title}
        <small>{scope}</small>
      </div>
      {commands.map(([command, label, Icon, enabled]) => (
        <button
          type="button"
          key={command}
          role="menuitem"
          tabIndex={-1}
          disabled={!enabled}
          data-command={command}
          onClick={() => run(command)}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
