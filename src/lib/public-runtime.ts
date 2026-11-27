import { mountSiteMotion } from "./site-motion";
import { observePage } from "./form-attribution";
import { saveTripContext } from "./trip-context";
import { choiceKey, measure } from "./site-measurement";
const all = <T extends Element = HTMLElement>(root: ParentNode, selector: string) =>
  Array.from(root.querySelectorAll<T>(selector));
function navigation() {
  const header = document.querySelector<HTMLElement>(".site-header");
  if (!header) return;
  const nav = header.querySelector<HTMLElement>("#site-navigation")!,
    toggle = header.querySelector<HTMLButtonElement>(".site-menu-toggle")!;
  const group = header.querySelector<HTMLElement>(".dest-nav")!,
    dest = group.querySelector<HTMLButtonElement>("button")!,
    panel = group.querySelector<HTMLElement>(".dest-popover")!;
  let pinned = false,
    closeTimer = 0;
  function submenu(open: boolean) {
    clearTimeout(closeTimer);
    panel.hidden = !open;
    dest.setAttribute("aria-expanded", String(open));
    if (!open) pinned = false;
  }
  function mobile(open: boolean) {
    nav.dataset["mobileOpen"] = String(open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "סגירה" : "תפריט";
    submenu(false);
    if (open) nav.querySelector("a")?.focus({ preventScroll: true });
  }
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
  group.addEventListener("focusout", (e) => {
    if (!group.contains(e.relatedTarget as Node)) submenu(false);
  });
  header.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !header.contains(e.relatedTarget as Node)) mobile(false);
  });
  document.addEventListener("pointerdown", (e) => {
    if (!header.contains(e.target as Node)) mobile(false);
    else if (!group.contains(e.target as Node)) submenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!panel.hidden) {
      submenu(false);
      dest.focus();
    } else if (nav.dataset["mobileOpen"] === "true") {
      mobile(false);
      toggle.focus();
    }
  });
  desktop.addEventListener("change", () => mobile(false));
}
function slides(root: HTMLElement) {
  const photos = all<HTMLImageElement>(root, ".p-hero-image"),
    picks = all<HTMLButtonElement>(root, ".p-slide-pick"),
    play = root.querySelector<HTMLButtonElement>(".p-slide-play")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active = 0,
    paused = false,
    serial = 0,
    timer = 0;
  function update() {
    clearInterval(timer);
    play.hidden = reduced.matches;
    play.style.display = reduced.matches ? "none" : "";
    const label = paused ? "המשך הצגת התמונות" : "עצירת החלפת התמונות";
    play.setAttribute("aria-label", label);
    play.title = label;
    const svg = play.querySelector("svg");
    if (svg) svg.innerHTML = paused ? '<path d="m6 3 15 9-15 9z"/>' : '<path d="M8 4v16M16 4v16"/>';
    if (!paused && !reduced.matches && !document.hidden)
      timer = window.setInterval(() => void choose((active + 1) % photos.length, false), 6000);
  }
  async function choose(i: number, manual: boolean) {
    if (manual) paused = true;
    const turn = ++serial;
    update();
    try {
      await photos[i]!.decode();
    } catch {
      return;
    }
    if (turn !== serial) return;
    active = i;
    photos.forEach((p, k) => {
      p.dataset["active"] = String(i === k);
      p.setAttribute("aria-hidden", String(i !== k));
      picks[k]?.setAttribute("aria-pressed", String(i === k));
    });
  }
  picks.forEach((p, i) => (p.onclick = () => void choose(i, true)));
  play.onclick = () => {
    paused = !paused;
    update();
  };
  reduced.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  update();
}
function itinerary(root: HTMLElement) {
  const tabs = all<HTMLButtonElement>(root, '[role="tab"]'),
    panels = all(root, '[role="tabpanel"]'),
    [prev, next] = all<HTMLButtonElement>(root, ".route-arrows button");
  if (!tabs.length || !prev || !next) return;
  let current = 0;
  function select(n: number, focus = false) {
    current = Math.max(0, Math.min(n, tabs.length - 1));
    tabs.forEach((t, i) => {
      const on = i === current;
      t.tabIndex = on ? 0 : -1;
      t.setAttribute("aria-selected", String(on));
      panels[i]!.hidden = !on;
    });
    prev!.disabled = !current;
    next!.disabled = current === tabs.length - 1;
    const tab = tabs[current]!;
    if (focus) tab.focus({ preventScroll: true });
    const rail = tab.parentElement!,
      r = rail.getBoundingClientRect(),
      t = tab.getBoundingClientRect();
    if (t.left < r.left || t.right > r.right)
      rail.scrollBy({ left: t.left - r.left - (r.width - t.width) / 2, behavior: "instant" });
    const live = root.querySelector("[aria-live]");
    if (live) live.textContent = tab.getAttribute("aria-label");
  }
  tabs.forEach((t, i) => {
    t.onclick = () => select(i);
    t.onkeydown = (e) => {
      const dest = {
        ArrowLeft: (i + 1) % tabs.length,
        ArrowRight: (i + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[e.key];
      if (dest !== undefined) {
        e.preventDefault();
        select(dest, true);
      }
    };
  });
  prev.onclick = () => select(current - 1);
  next.onclick = () => select(current + 1);
}
function measurement(root: HTMLElement) {
  const cfg = { ga: root.dataset["ga"], pixel: root.dataset["pixel"] };
  if (!cfg.ga && !cfg.pixel) return;
  let state = "ask";
  try {
    state = localStorage.getItem(choiceKey) || state;
  } catch {
    /* storage unavailable */
  }
  function draw() {
    measure(cfg, state, true, location.pathname);
    root.replaceChildren();
    if (state === "ask") {
      const box = document.createElement("aside");
      box.className = "cms-consent";
      box.setAttribute("aria-label", "העדפות מדידה");
      box.innerHTML =
        '<p>אפשר לאפשר מדידת ביקורים באתר כדי לעזור לנו לשפר אותו. <a href="/privacy">פרטים על הפרטיות</a></p>';
      root.append(box);
      add(box, "לאפשר מדידה", "allow");
      add(box, "להמשיך בלי מדידה", "deny");
    } else if (location.pathname === "/privacy")
      add(root, "שינוי העדפות מדידה", "ask").className = "cms-choice";
  }
  function add(parent: HTMLElement, label: string, value: string) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => {
      state = value;
      try {
        localStorage.setItem(choiceKey, value);
      } catch {
        /* visit only */
      }
      draw();
    };
    parent.append(button);
    return button;
  }
  draw();
}
document.addEventListener("click", (e) => {
  const action =
    e.target instanceof Element
      ? e.target.closest<HTMLElement>("[data-open-popup],[data-close-popup]")
      : null;
  if (!action) return;
  const id = action.dataset["openPopup"],
    dialog = id ? document.getElementById(id) : action.closest("dialog");
  if (!(dialog instanceof HTMLDialogElement) || !dialog.hasAttribute("data-site-popup")) return;
  e.preventDefault();
  if (!id) {
    dialog.close();
    return;
  }
  dialog.showModal();
  dialog.querySelector<HTMLElement>("[data-close-popup]")?.focus();
});
navigation();
all(document, ".p-hero-slides").forEach(slides);
all(document, ".route-interactive").forEach(itinerary);
all(document, ".hub-filters button").forEach(
  (btn) =>
    (btn.onclick = () => {
      const category = btn.dataset["category"];
      all(document, ".hub-filters button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn)),
      );
      all(document, ".hub-grid [data-category]").forEach((card) => {
        card.hidden = category !== "all" && category !== card.dataset["category"];
      });
    }),
);
all(document, "[data-trip-experience]").forEach(
  (link) =>
    (link.onclick = () => {
      const name = link.dataset["tripName"]!,
        slug = link.dataset["tripExperience"]!;
      saveTripContext({
        source: "experience-page",
        selected: [{ kind: "experience", slug, name }],
        directions: [name],
        summary: link.dataset["tripSummary"],
      });
    }),
);
all(document, "[data-site-measurement]").forEach(measurement);
observePage(location.pathname);
mountSiteMotion();
