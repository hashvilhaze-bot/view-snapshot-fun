export function navigation() {
  const header = document.querySelector<HTMLElement>(".site-header"),
    nav = header?.querySelector<HTMLElement>("#site-navigation"),
    toggle = header?.querySelector<HTMLButtonElement>(".site-menu-toggle");
  if (!header || !nav || !toggle) return;
  const controller = new AbortController(),
    opts = { signal: controller.signal },
    desktop = matchMedia("(min-width: 64rem)");
  const groups = Array.from(nav.querySelectorAll<HTMLElement>(".dest-nav"));
  let active: HTMLElement | undefined,
    pinned = false,
    timer = 0;
  function submenu(group?: HTMLElement, pin = false) {
    clearTimeout(timer);
    for (const g of groups) {
      const button = g.querySelector("button"),
        panel = g.querySelector<HTMLElement>(".dest-popover");
      if (button && panel) {
        button.setAttribute("aria-expanded", String(g === group));
        panel.hidden = g !== group;
      }
    }
    active = group;
    pinned = pin;
  }
  function mobile(open: boolean) {
    nav!.dataset["mobileOpen"] = String(open);
    toggle!.setAttribute("aria-expanded", String(open));
    toggle!.textContent = open
      ? toggle!.dataset["openLabel"] || "סגירה"
      : toggle!.dataset["closedLabel"] || "תפריט";
    submenu();
    if (open) nav!.querySelector<HTMLElement>("a,button")?.focus({ preventScroll: true });
  }
  toggle.addEventListener("click", () => mobile(nav.dataset["mobileOpen"] !== "true"), opts);
  for (const group of groups) {
    group
      .querySelector("button")
      ?.addEventListener(
        "click",
        () => submenu(active === group && pinned ? undefined : group, true),
        opts,
      );
    group.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType === "mouse" && desktop.matches)
          submenu(group, active === group && pinned);
      },
      opts,
    );
    group.addEventListener(
      "pointerleave",
      () => {
        timer = window.setTimeout(() => {
          if (active === group && !pinned && !group.contains(document.activeElement)) submenu();
        }, 300);
      },
      opts,
    );
    group.addEventListener(
      "focusout",
      (e) => {
        if (active === group && !group.contains(e.relatedTarget as Node)) submenu();
      },
      opts,
    );
  }
  nav.addEventListener(
    "click",
    (e) => {
      if (e.target instanceof Element && e.target.closest("a")) mobile(false);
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
      else if (active && !active.contains(e.target as Node)) submenu();
    },
    opts,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape") return;
      if (active) {
        const button = active.querySelector("button");
        submenu();
        button?.focus();
      } else if (nav.dataset["mobileOpen"] === "true") {
        mobile(false);
        toggle.focus();
      }
    },
    opts,
  );
  desktop.addEventListener("change", () => mobile(false), opts);
  toggle.disabled = false;
  return () => {
    clearTimeout(timer);
    controller.abort();
    toggle.disabled = true;
  };
}
