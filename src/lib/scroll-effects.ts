import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const groupItem =
  ".motion-group > *, .archive-grid > .archive-card, .quick-facts > .fact-cell, .p-cat, #process ol > li";
const introItem =
  ".motion-hero > :is(h1, h2, .p-hero-intro, .p-lead, .jr-deck, .p-hero-ctas, .hero-actions, .motion-actions)";
const photoFrame = ".p-photo-frame, .p-story-wide";
const interactive =
  "nav, aside, form, dialog, details, button, [role=tabpanel], [aria-live], [inert], .sr-only, .p-slide-nav, .p-hero-images";

function rowDelay(el: HTMLElement) {
  // Layout coordinates stay stable while the items themselves are translated.
  const siblings = Array.from(el.parentElement!.children);
  const preceding = siblings.filter(
    (sibling) =>
      sibling instanceof HTMLElement &&
      !sibling.hidden &&
      sibling.offsetWidth > 0 &&
      Math.abs(sibling.offsetTop - el.offsetTop) < 3 &&
      sibling.offsetLeft > el.offsetLeft,
  );
  return Math.min(preceding.length, 3) * 0.055;
}

export function attachScrollEffects(main: HTMLElement) {
  const media = gsap.matchMedia();
  media.add({ small: "(max-width: 767px)", large: "(min-width: 768px)" }, (context) => {
    const small = !!context.conditions?.["small"];
    const events = new AbortController();
    const active = new Map<HTMLElement, () => void>();
    const triggers: ScrollTrigger[] = [];
    const all = (selector: string) => Array.from(main.querySelectorAll<HTMLElement>(selector));

    function reveal(trigger: HTMLElement, target: HTMLElement, delay: () => number, photo = false) {
      const effect = photo ? "motion-photo-entering" : "motion-entering";
      let tween: gsap.core.Tween | undefined;
      function clear() {
        tween?.kill();
        tween = undefined;
        active.delete(target);
        target.classList.remove(effect);
        target.style.removeProperty("--motion-entry");
      }
      function play() {
        clear();
        if (target.contains(document.activeElement) || !target.getClientRects().length) return;
        target.classList.add(effect);
        active.set(target, clear);
        tween = gsap.fromTo(
          target,
          { "--motion-entry": 1 },
          {
            "--motion-entry": 0,
            delay: delay(),
            duration: small ? 0.28 : photo ? 0.55 : 0.4,
            ease: "power2.out",
            onComplete: clear,
          },
        );
      }
      triggers.push(
        ScrollTrigger.create({
          trigger,
          start: "top bottom",
          // Include the lift in the exit boundary during a fast downward scroll.
          end: () =>
            "bottom top-=" + (photo ? 0 : Math.min(innerWidth * (small ? 0.014 : 0.024), 48)),
          onEnter: play,
          onEnterBack: play,
          onLeave: clear,
          onLeaveBack: clear,
        }),
      );
    }

    for (const hero of all(".motion-hero")) {
      const items = Array.from(hero.children).filter(
        (el): el is HTMLElement => el instanceof HTMLElement && el.matches(introItem),
      );
      items.forEach((el, i) => reveal(el, el, () => i * (small ? 0.035 : 0.055)));
    }
    const interactivePage = ["/quote", "/match", "/treks/compare"].includes(
      location.pathname.replace(/\/$/, ""),
    );
    if (!interactivePage) {
      for (const el of all(groupItem)) {
        if (!el.closest(interactive) && !el.parentElement?.closest(groupItem))
          reveal(el, el, () => (small ? 0 : rowDelay(el)));
      }
      for (const el of all("h2, h3, p, figure, .inner-hero-photo, .motion-reveal")) {
        if (
          el.closest(interactive + ", .motion-hero, " + groupItem) ||
          el.parentElement?.closest("figure") ||
          el.querySelector(photoFrame + ", [data-p-depth]") ||
          el.matches(".p-kicker") ||
          el.parentElement?.closest(".motion-reveal")
        )
          continue;
        reveal(el, el, () => 0);
      }
      for (const frame of all(photoFrame)) {
        const image = frame.querySelector<HTMLElement>(":scope > img");
        if (image) reveal(frame, image, () => 0, true);
      }
      if (!small) {
        for (const image of all("[data-p-depth]")) {
          const frame = image.parentElement!;
          const travel = () =>
            Math.min(
              innerWidth * 0.006,
              Math.max(0, (image.offsetHeight - frame.clientHeight) / 2),
            );
          gsap.fromTo(
            image,
            { y: () => -travel() },
            {
              y: travel,
              ease: "none",
              scrollTrigger: {
                trigger: frame,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.35,
                invalidateOnRefresh: true,
              },
            },
          );
        }
      }
    }
    main.addEventListener(
      "focusin",
      (e) => {
        if (e.target instanceof Element) {
          const target = e.target.closest<HTMLElement>(".motion-entering, .motion-photo-entering");
          if (target) active.get(target)?.();
        }
      },
      { signal: events.signal },
    );

    let timer = 0;
    const refresh = () => {
      if (events.signal.aborted) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 100);
    };
    const resize = new ResizeObserver(refresh);
    resize.observe(main);
    main.addEventListener("load", refresh, { capture: true, signal: events.signal });
    main.addEventListener("toggle", refresh, { capture: true, signal: events.signal });
    void document.fonts.ready.then(refresh);
    return () => {
      events.abort();
      resize.disconnect();
      clearTimeout(timer);
      triggers.forEach((trigger) => trigger.kill());
      active.forEach((clear) => clear());
    };
  });
  return () => media.revert();
}
