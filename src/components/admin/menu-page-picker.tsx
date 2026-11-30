import { useId, useMemo, useRef, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { publicPages } from "@/lib/site-pages";
import { redirectTarget, type MenuItem, type MenuLink } from "@/lib/site-controls";
import type { PublicConfig } from "@/lib/cms";
import { menuKey, type MenuGroup } from "./menu-order";
function searchText(text: string) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['״׳"’]/g, "")
    .replace(/[-/]/g, " ");
}

export function MenuPagePicker({
  cms,
  items,
  add,
}: {
  cms: PublicConfig;
  items: MenuItem[];
  add: (group: MenuGroup | null, link: MenuLink) => void;
}) {
  const [query, setQuery] = useState(""),
    [destination, setDestination] = useState(""),
    [open, setOpen] = useState(false);
  const id = useId();
  const searchInput = useRef<HTMLInputElement>(null);
  const groups = items.filter((item): item is MenuGroup => "children" in item);
  const group = groups.find((g) => menuKey(g) === destination) ?? null;
  const list = group?.children ?? items;
  const pages = useMemo(
    () =>
      publicPages(cms).filter(
        (p) => !redirectTarget(p.path, cms.controls?.site_redirects?.items ?? [], cms.library),
      ),
    [cms],
  );
  const words = searchText(query).trim().split(/\s+/).filter(Boolean);
  const results = pages.filter((p) =>
    words.every((w) => searchText(p.name + " " + p.path).includes(w)),
  );
  return (
    <div
      className="menu-page-picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          searchInput.current?.focus();
          setOpen(false);
        }
      }}
    >
      <div className="menu-search-fields">
        <label>
          הוספת עמוד מהאתר
          <span className="menu-search-input">
            <Search size={18} aria-hidden="true" />
            <input
              ref={searchInput}
              type="search"
              autoComplete="off"
              placeholder="חיפוש לפי שם או כתובת"
              aria-controls={id}
              value={query}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setOpen(true);
                  document
                    .getElementById(id)
                    ?.querySelector<HTMLButtonElement>("button:not(:disabled)")
                    ?.focus();
                }
              }}
            />
          </span>
        </label>
        {groups.length > 0 && (
          <label>
            מיקום ההוספה
            <select
              value={group ? menuKey(group) : ""}
              onChange={(e) => {
                setDestination(e.target.value);
                setOpen(true);
              }}
            >
              <option value="">תפריט ראשי</option>
              {groups.map((g) => (
                <option key={menuKey(g)} value={menuKey(g)}>
                  {g.label || "תת־תפריט ללא שם"}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <span className="sr-only" role="status">
        {open && query && results.length > 0 ? `נמצאו ${results.length} עמודים` : ""}
      </span>
      <div id={id} hidden={!open}>
        {list.length >= 40 && (
          <p role="status">
            בתפריט הזה יש 40 פריטים. כדי להוסיף עמוד, פנו בו מקום או בחרו מיקום אחר.
          </p>
        )}
        {results.length ? (
          <ul className="menu-search-results" aria-label="עמודים להוספה לתפריט">
            {results.map((p) => {
              const exists = list.some((x) => "href" in x && x.href === p.path);
              return (
                <li key={p.path}>
                  <div>
                    <strong>{p.name}</strong>
                    <bdi dir="ltr">{p.path}</bdi>
                  </div>
                  <button
                    type="button"
                    disabled={exists || list.length >= 40}
                    aria-label={exists ? p.name + " כבר בתפריט" : "הוספת " + p.name}
                    onClick={() => {
                      searchInput.current?.focus({ preventScroll: true });
                      add(group, { label: p.name.slice(0, 100), href: p.path });
                    }}
                  >
                    {exists ? <Check size={16} /> : <Plus size={16} />}{" "}
                    {exists ? "בתפריט" : "הוספה"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p role="status">לא נמצאו עמודים. נסו שם אחר או חלק מהכתובת.</p>
        )}
      </div>
    </div>
  );
}
