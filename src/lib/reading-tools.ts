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
  function apply() {
    const wasReduced = html.hasAttribute("data-reading-motion");
    if (options.size === "normal") delete html.dataset["readingSize"];
    else html.dataset["readingSize"] = options.size;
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
    if (root.contains(target) || !(target instanceof HTMLElement) || target === document.body) {
      launch.removeAttribute("data-away-from-focus");
      return;
    }
    const at = target.getBoundingClientRect();
    const button = launch.getBoundingClientRect();
    launch.toggleAttribute(
      "data-away-from-focus",
      target.matches(":focus-visible") &&
        at.right > button.left &&
        at.left < button.right &&
        at.bottom > button.top &&
        at.top < button.bottom,
    );
  }
  document.addEventListener("focusin", protectFocus, events);
  window.addEventListener("resize", protectFocus, events);
  window.addEventListener("scroll", protectFocus, { ...events, passive: true });
  apply();
  launch.hidden = false;
  return () => {
    controller.abort();
    if (panel.open) panel.close();
    launch.hidden = true;
    options = defaults();
    apply();
  };
}
