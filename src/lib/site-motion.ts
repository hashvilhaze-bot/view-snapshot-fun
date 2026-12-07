import { watchReducedMotion } from "./reading-tools";

let unmount: (() => void) | undefined;

export function mountSiteMotion() {
  unmount?.();
  const main = document.querySelector<HTMLElement>(".pilot main#main-content");
  if (
    !main ||
    main.closest(".admin-surface, [inert]") ||
    !main.querySelector(
      ".motion-hero, .motion-group, .archive-grid, .p-read, .p-photo-pair, .jr-body",
    )
  )
    return;

  let generation = 0;
  let dispose: (() => void) | undefined;
  const stopWatching = watchReducedMotion((reduced) => {
    const current = ++generation;
    dispose?.();
    dispose = undefined;
    if (!reduced) {
      void import("./scroll-effects")
        .then(({ attachScrollEffects }) => {
          if (current === generation && main.isConnected) dispose = attachScrollEffects(main);
        })
        .catch(() => {
          /* Motion is optional. The document is already visible. */
        });
    }
  });

  const stop = () => {
    ++generation;
    stopWatching();
    dispose?.();
    if (unmount === stop) unmount = undefined;
  };
  unmount = stop;
  return stop;
}
