import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  BriefcaseBusiness,
  BookOpen,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  Eye,
  FileText,
  History,
  Home,
  LayoutDashboard,
  LibraryBig,
  Images,
  Menu,
  Mountain,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Plug,
  Settings,
  ListTree,
  CornerDownLeft,
  Users,
} from "lucide-react";
import { adminSections } from "./sections";
import { canOpen, roles, usePermissions } from "@/lib/team";

const icons = {
  "/admin/form-actions": ClipboardList,
  "/admin/guide": BookOpen,
  "/admin/menus": ListTree,
  "/admin/settings": Settings,
  "/admin/redirects": CornerDownLeft,
  "/admin": LayoutDashboard,
  "/admin/content": LibraryBig,
  "/admin/media": Images,
  "/admin/users": Users,
  "/admin/leads": ClipboardList,
  "/admin/trips": BriefcaseBusiness,
  "/admin/reports": ChartColumn,
  "/admin/calendar": CalendarDays,
  "/admin/home": Home,
  "/admin/treks": Mountain,
  "/admin/seo": FileText,
  "/admin/statistics": Eye,
  "/admin/integrations": Plug,
  "/admin/history": History,
  "/design-guide": Palette,
};
export function TeamNav() {
  const access = usePermissions(),
    [compact, setCompact] = useState(false),
    [open, setOpen] = useState(false);
  const sections = adminSections.filter((s) => canOpen(s.to, access));
  return (
    <nav
      className="ops-nav team-nav"
      data-compact={compact}
      data-open={open}
      aria-label="ניווט מערכת הניהול"
    >
      <div className="team-nav-bar">
        <span>{roles[access.role]}</span>
        <button
          className="team-collapse"
          aria-label={compact ? "הרחבת התפריט" : "צמצום התפריט"}
          aria-expanded={!compact}
          onClick={() => setCompact(!compact)}
        >
          {compact ? <PanelRightOpen /> : <PanelRightClose />}
        </button>
        <button
          className="team-mobile-toggle"
          aria-expanded={open}
          aria-controls="team-groups"
          onClick={() => setOpen(!open)}
        >
          <Menu />
          תפריט ניהול
        </button>
      </div>
      <div id="team-groups" className="team-groups">
        {["מערכת", "תוכן", "תוכן האתר", "ניהול"].map((group) => {
          const entries = sections.filter((s) => s.section === group);
          return (
            entries.length > 0 && (
              <div className="team-group" key={group}>
                {group !== "מערכת" && <span>{group}</span>}
                {entries.map((s) => {
                  const Icon = icons[s.to];
                  return (
                    <Link
                      key={s.to}
                      to={s.to}
                      aria-label={s.name}
                      title={s.name}
                      activeOptions={{ exact: true }}
                      onClick={() => setOpen(false)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{s.name}</span>
                    </Link>
                  );
                })}
              </div>
            )
          );
        })}
      </div>
    </nav>
  );
}
