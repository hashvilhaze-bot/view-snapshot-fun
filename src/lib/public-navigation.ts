export function navigation() {
  const header = document.querySelector<HTMLElement>(".site-header");
  if (!header) return undefined;
  const nav = header.querySelector<HTMLElement>("#site-navigation"),
    toggle = header.querySelector<HTMLButtonElement>(".site-menu-toggle");
  const group = header.querySelector<HTMLElement>(".dest-nav"),
    dest = group?.querySelector<HTMLButtonElement>("button"),
    panel = group?.querySelector<HTMLElement>(".dest-popover");
  if (!nav || !toggle || !group || !dest || !panel) return undefined;
  const controller = new AbortController(),
    opts = { signal: controller.signal };
  let pinned = false,
    closeTimer = 0;
  const submenu = (open: boolean) => {
    clearTimeout(closeTimer);
    panel.hidden = !open;
    dest.setAttribute("aria-expanded", String(open));
    if (!open) pinned = false;
  };
  const mobile = (open: boolean) => {
    nav.dataset["mobileOpen"] = String(open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "סגירה" : "תפריט";
    submenu(false);
    if (open) nav.querySelector("a")?.focus({ preventScroll: true });
  };
  toggle.onclick = () => mobile(nav.dataset["mobileOpen"] !== "true");
  dest.onclick = () => {
    pinned = !pinned;
    submenu(pinned);
  };
  const desktop = matchMedia("(min-width: 64rem)");
  group.onpointerenter = (e) => {
    if (e.pointerType === "mouse" && desktop.matches) submenu(true);
  };
  group.onpointerleave = () => {
    closeTimer = window.setTimeout(() => {
      if (!pinned && !group.contains(document.activeElement)) submenu(false);
    }, 300);
  };
  group.addEventListener(
    "focusout",
    (e) => {
      if (!group.contains(e.relatedTarget as Node)) submenu(false);
    },
    opts,
  );
  header.addEventListener(
    "focusout",
    (e) => {
      if (e.relatedTarget && !header.contains(e.relatedTarget as Node)) mobile(false);
    },
    opts,
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!header.contains(e.target as Node)) mobile(false);
      else if (!group.contains(e.target as Node)) submenu(false);
    },
    opts,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape") return;
      if (!panel.hidden) {
        submenu(false);
        dest.focus();
      } else if (nav.dataset["mobileOpen"] === "true") {
        mobile(false);
        toggle.focus();
      }
    },
    opts,
  );
  desktop.addEventListener("change", () => mobile(false), opts);
  return () => {
    controller.abort();
    clearTimeout(closeTimer);
  };
}
