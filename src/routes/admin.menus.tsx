import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type PointerEvent } from "react";
import { ChevronUp, ChevronDown, Trash2, Plus, GripVertical } from "lucide-react";
import { SiteControlPanel, PageOptions } from "@/components/admin/site-control-panel";
import {
  navSchema,
  type MenuItem,
  type MenuLink,
  type Menus,
  validMenuUrl,
} from "@/lib/site-controls";
import { defaultHeader, defaultFooter } from "@/lib/site-menus";
import { MenuPagePicker } from "@/components/admin/menu-page-picker";
import { startMenuDrag } from "@/components/admin/menu-drag";
import {
  editedItem,
  menuKey,
  moveMenuRow,
  type MenuRow,
  type MenuGroup,
} from "@/components/admin/menu-order";
import { publishedCatalog } from "@/lib/published-catalog";
import type { PublicConfig } from "@/lib/cms";

export const Route = createFileRoute("/admin/menus")({ component: MenusPage });
function menuError(v: Menus) {
  for (const items of [v.header, v.footer])
    for (const item of items ?? []) {
      if (!item.label.trim()) return "כתבו שם לכל פריט בתפריט.";
      const children = "children" in item ? item.children : [item];
      if (!children.length) return "הוסיפו לפחות קישור אחד לתת־התפריט.";
      if (children.some((c) => !c.label.trim() || !validMenuUrl(c.href)))
        return "בדקו את השם והכתובת של הקישורים. אפשר לבחור עמוד באתר או להזין כתובת חיצונית שמתחילה ב־https://.";
    }
  return "";
}
function MenusPage() {
  const { cms } = Route.useRouteContext();
  return (
    <SiteControlPanel
      title="תפריטים"
      intro="בחרו איזה תפריט לערוך. הניווט הראשי משותף למחשב ולנייד. השינויים נכנסים לתוקף בלחיצה על שמירה."
      section="site_menus"
      schema={navSchema}
      validate={menuError}
      button="שמירת התפריטים"
    >
      {(v, change) => <MenuEditor cms={cms} value={v} change={change} />}
    </SiteControlPanel>
  );
}
function MenuEditor({
  cms,
  value,
  change,
}: {
  cms: PublicConfig;
  value: Menus;
  change: (v: Menus) => void;
}) {
  const [tab, setTab] = useState<"header" | "footer">("header");
  const header = useMemo(() => defaultHeader(publishedCatalog(cms).destinations), [cms]);
  const items = value[tab] ?? (tab === "header" ? header : defaultFooter);
  const [notice, setNotice] = useState("");
  function changeRows(rows: MenuItem[]) {
    change(
      tab === "header"
        ? { ...value, header: rows }
        : { ...value, footer: rows.filter((x): x is MenuLink => "href" in x) },
    );
  }
  function drag(e: PointerEvent<HTMLButtonElement>, source: MenuRow) {
    startMenuDrag(e, items, source, (to, place) => {
      const next = moveMenuRow(items, source, to, place);
      changeRows(next);
      setNotice("המיקום של " + (source.item.label || "הפריט") + " עודכן.");
    });
  }
  function selectTab(next: "header" | "footer") {
    setTab(next);
    setNotice("");
  }

  return (
    <>
      <div className="control-tabs" role="group" aria-label="בחירת תפריט">
        <button type="button" aria-pressed={tab === "header"} onClick={() => selectTab("header")}>
          תפריט ראשי
        </button>
        <button type="button" aria-pressed={tab === "footer"} onClick={() => selectTab("footer")}>
          תפריט תחתון
        </button>
      </div>
      <section key={tab} className="control-card" data-menu-tree>
        <h3>{tab === "header" ? "הניווט בראש האתר" : "קישורי ״מכאן ממשיכים״ בפוטר"}</h3>
        <MenuPagePicker
          cms={cms}
          items={items}
          add={(group, link) => {
            changeRows(
              group
                ? items.map((x) =>
                    x === group
                      ? editedItem(group, { ...group, children: [...group.children, link] })
                      : x,
                  )
                : [...items, link],
            );
            setNotice(
              "נוסף הקישור ״" +
                link.label +
                "״ ל" +
                (group?.label || (tab === "header" ? "תפריט הראשי" : "תפריט התחתון")) +
                ".",
            );
          }}
        />
        <p className="menu-order-help">
          גררו את ידית הנקודות כדי לשנות את הסדר. אפשר גם להשתמש בחצים.
        </p>
        <MenuRows items={items} groups={tab === "header"} change={changeRows} drag={drag} />
        <p className="sr-only" role="status">
          {notice}
        </p>
        {value[tab] && (
          <button
            className="ve-link"
            type="button"
            onClick={() => {
              const n = { ...value };
              delete n[tab];
              change(n);
            }}
          >
            שחזור תפריט ברירת המחדל
          </button>
        )}
      </section>
      <PageOptions cms={cms} />
    </>
  );
}
function MenuRows({
  items,
  change,
  groups = false,
  parent = null,
  drag,
}: {
  items: MenuItem[];
  change: (v: MenuItem[]) => void;
  groups?: boolean;
  parent?: MenuGroup | null;
  drag: (e: PointerEvent<HTMLButtonElement>, source: MenuRow) => void;
}) {
  const update = (i: number, item: MenuItem) =>
    change(items.map((old, k) => (k === i ? editedItem(old, item) : old)));
  const move = (i: number, j: number) => {
    const next = items.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    change(next);
    const id = menuKey(items[i]!);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(`[data-menu-row="${id}"] > .control-menu-line .menu-grip`)
        ?.focus({ preventScroll: true }),
    );
  };
  return (
    <>
      <ol className="control-menu-list">
        {items.map((item, i) => (
          <li key={menuKey(item)} data-menu-row={menuKey(item)} className="control-menu-row">
            <div className="control-menu-line">
              <label>
                שם בתפריט
                <input
                  value={item.label}
                  maxLength={100}
                  required
                  onChange={(e) => update(i, { ...item, label: e.target.value })}
                />
              </label>
              {"href" in item ? (
                <label>
                  כתובת הקישור
                  <input
                    dir="ltr"
                    list="site-page-choices"
                    value={item.href}
                    maxLength={800}
                    required
                    placeholder="/contact"
                    onChange={(e) => update(i, { ...item, href: e.target.value })}
                  />
                </label>
              ) : (
                <span className="control-kind">תת־תפריט</span>
              )}
              <div className="control-order">
                <button
                  type="button"
                  className="menu-grip"
                  title="גרירה לשינוי הסדר"
                  aria-label={"גרירת " + (item.label || "פריט")}
                  onPointerDown={(e) => drag(e, { item, parent })}
                  onKeyDown={(e) => {
                    const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
                    if (!step) return;
                    e.preventDefault();
                    if (i + step >= 0 && i + step < items.length) move(i, i + step);
                  }}
                >
                  <GripVertical aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={i === 0}
                  aria-label={"העלאת " + item.label + " למעלה"}
                  onClick={() => move(i, i - 1)}
                >
                  <ChevronUp />
                </button>
                <button
                  type="button"
                  disabled={i === items.length - 1}
                  aria-label={"הורדת " + item.label + " למטה"}
                  onClick={() => move(i, i + 1)}
                >
                  <ChevronDown />
                </button>
                <button
                  type="button"
                  aria-label={"הסרת " + (item.label || "פריט")}
                  onClick={() => change(items.filter((_, k) => k !== i))}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
            {"children" in item && (
              <details className="control-submenu">
                <summary>
                  קישורים בתוך {item.label || "תת־התפריט"} ({item.children.length})
                </summary>
                <MenuRows
                  items={item.children}
                  parent={item}
                  drag={drag}
                  change={(rows) =>
                    update(i, { ...item, children: rows.filter((x): x is MenuLink => "href" in x) })
                  }
                />
              </details>
            )}
          </li>
        ))}
      </ol>
      <div className="control-add">
        <button
          type="button"
          disabled={items.length >= 40}
          onClick={() => change([...items, { label: "", href: "" }])}
        >
          <Plus /> הוספת קישור
        </button>
        {groups && (
          <button
            type="button"
            disabled={items.length >= 40}
            onClick={() => change([...items, { label: "", children: [{ label: "", href: "" }] }])}
          >
            הוספת תת־תפריט
          </button>
        )}
      </div>
    </>
  );
}
