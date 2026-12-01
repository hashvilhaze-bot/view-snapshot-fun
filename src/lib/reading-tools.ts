const storageKey = "hashvil.reading.v1";
const toggles = ["spacing", "contrast", "links", "motion"] as const;
type Options = {
  size: "normal" | "large" | "larger";
} & Record<(typeof toggles)[number], boolean>;
function defaults(): Options {
  return { size: "normal", spacing: false, contrast: false, links: false, motion: false };
}
function read(): Options {
  const options = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved?.size === "large" || saved?.size === "larger") options.size = saved.size;
    for (const key of toggles) options[key] = saved?.[key] === true;
  } catch {
    /* Preferences are optional when browser storage is unavailable. */
  }
  return options;
}
const motionEvent = "hashvil:reading-motion";
export function watchReducedMotion(update: (reduced: boolean) => void) {
  const system = matchMedia("(prefers-reduced-motion: reduce)");
  const sync = () =>
    update(system.matches || document.documentElement.hasAttribute("data-reading-motion"));
  system.addEventListener("change", sync);
  document.addEventListener(motionEvent, sync);
  sync();
  return () => {
    system.removeEventListener("change", sync);
    document.removeEventListener(motionEvent, sync);
  };
}

export function bindReadingTools(root: HTMLElement) {
  const launch = root.querySelector<HTMLButtonElement>(".reading-launch")!;
  const launchers = [...root.querySelectorAll<HTMLElement>(".reading-launch,.wa-launch")];
  const panel = root.querySelector<HTMLDialogElement>("dialog")!;
  if (typeof panel.showModal !== "function" || root.closest("[inert]")) return;
  const close = panel.querySelector<HTMLButtonElement>("[data-reading-close]")!;
  const reset = panel.querySelector<HTMLButtonElement>("[data-reading-reset]")!;
  const last = panel.querySelector<HTMLAnchorElement>("a")!;
  const size = panel.querySelector<HTMLSelectElement>("select")!;
  const status = panel.querySelector<HTMLElement>("[data-reading-status]")!;
  const html = document.documentElement;
  const controller = new AbortController();
  const events = { signal: controller.signal };
  let options = read();
  const headingSelector = ".site-public :is(h1,h2,h3,h4,h5,h6)";
  function scaleHeadings() {
    if (options.size === "normal") return;
    html.setAttribute("data-measure-headings", "");
    const headings = Array.from(document.querySelectorAll<HTMLElement>(headingSelector));
    const factor = options.size === "larger" ? 1.5 : 1.25;
    const sizes = headings.map((h) => parseFloat(getComputedStyle(h).fontSize) * factor);
    headings.forEach((h, i) => h.style.setProperty("--reading-heading-size", sizes[i] + "px"));
    html.removeAttribute("data-measure-headings");
  }
  function apply() {
    const wasReduced = html.hasAttribute("data-reading-motion");
    if (options.size === "normal") delete html.dataset["readingSize"];
    else html.dataset["readingSize"] = options.size;
    scaleHeadings();
    size.value = options.size;
    for (const key of toggles) {
      html.toggleAttribute("data-reading-" + key, options[key]);
      panel.querySelector<HTMLInputElement>(`[name="${key}"]`)!.checked = options[key];
    }
    if (wasReduced !== options.motion) document.dispatchEvent(new Event(motionEvent));
  }
  function save() {
    apply();
    try {
      if (options.size === "normal" && toggles.every((key) => !options[key]))
        localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(options));
    } catch {
      /* Keep the settings for this page. */
    }
  }
  panel.addEventListener(
    "change",
    () => {
      options.size = size.value as Options["size"];
      for (const key of toggles)
        options[key] = panel.querySelector<HTMLInputElement>(`[name="${key}"]`)!.checked;
      status.textContent = "";
      save();
    },
    events,
  );
  launch.addEventListener(
    "click",
    () => {
      panel.showModal();
      close.focus();
    },
    events,
  );
  close.addEventListener("click", () => panel.close(), events);
  panel.addEventListener("close", () => launch.focus({ preventScroll: true }), events);
  panel.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        panel.close();
      } else if (
        e.key === "Tab" &&
        ((e.shiftKey && document.activeElement === close) ||
          (!e.shiftKey && document.activeElement === last))
      ) {
        e.preventDefault();
        (e.shiftKey ? last : close).focus();
      }
    },
    events,
  );
  reset.addEventListener(
    "click",
    () => {
      options = defaults();
      save();
      status.textContent = "ההתאמות אופסו.";
    },
    events,
  );
  window.addEventListener(
    "storage",
    (e) => {
      if (e.key === storageKey || e.key === null) {
        options = read();
        apply();
      }
    },
    events,
  );
  // Keep the launcher out of the way of the current keyboard target on small screens.
  function protectFocus() {
    const target = document.activeElement;
    for (const buttonEl of launchers) {
      if (root.contains(target) || !(target instanceof HTMLElement) || target === document.body) {
        buttonEl.removeAttribute("data-away-from-focus");
        continue;
      }
      const at = target.getBoundingClientRect();
      const button = buttonEl.getBoundingClientRect();
      buttonEl.toggleAttribute(
        "data-away-from-focus",
        target.matches(":focus-visible") &&
          at.right > button.left &&
          at.left < button.right &&
          at.bottom > button.top &&
          at.top < button.bottom,
      );
    }
  }
  document.addEventListener("focusin", protectFocus, events);
  apply();
  launch.hidden = false;
  // Check the actual hit targets, including controls added by the hosting platform.
  // Prefer the lower corner and move only when that position covers another action.
  const shifts = new Map<HTMLElement, number>();
  let frame = 0;
  function placeLauncher() {
    frame = 0;
    if (panel.open) return;
    const obstacles = Array.from(
      document.querySelectorAll<HTMLElement>(
        'a[href],button,input,textarea,select,label,summary,iframe,[role="button"],.cms-consent',
      ),
    )
      .filter((el) => !root.contains(el) && !el.closest("[hidden],dialog:not([open])"))
      .flatMap((el) => Array.from(el.getClientRects()))
      .filter((r) => r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0)
      .sort((a, b) => b.bottom - a.bottom);
    for (const floating of launchers) {
      const box = floating.getBoundingClientRect();
      const shift = shifts.get(floating) ?? 0;
      const baseTop = box.top + shift;
      let top = baseTop;
      for (const r of obstacles) {
        if (
          r.left < box.right &&
          r.right > box.left &&
          r.top < top + box.height + 3 &&
          r.bottom > top - 3
        )
          top = r.top - box.height - 6;
      }
      const next = top >= 4 ? baseTop - top : 0;
      if (next !== shift) {
        shifts.set(floating, next);
        floating.style.setProperty("--reading-shift", -next + "px");
      }
    }
    protectFocus();
  }
  function schedulePlacement() {
    if (!frame) frame = requestAnimationFrame(placeLauncher);
  }
  const layout = new ResizeObserver(schedulePlacement);
  layout.observe(document.body);
  const headingsChanged = new MutationObserver((changes) => {
    if (
      options.size !== "normal" &&
      changes.some((change) =>
        Array.from(change.addedNodes).some(
          (n) =>
            n instanceof Element &&
            (n.matches(headingSelector) || n.querySelector(headingSelector)),
        ),
      )
    )
      scaleHeadings();
  });
  headingsChanged.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", scaleHeadings, events);
  window.addEventListener("scroll", schedulePlacement, { ...events, passive: true });
  window.addEventListener("resize", schedulePlacement, events);
  document.addEventListener("toggle", schedulePlacement, { ...events, capture: true });
  panel.addEventListener("close", schedulePlacement, events);
  placeLauncher();
  return () => {
    controller.abort();
    layout.disconnect();
    headingsChanged.disconnect();
    cancelAnimationFrame(frame);
    if (panel.open) panel.close();
    launch.hidden = true;
    options = defaults();
    apply();
  };
}
