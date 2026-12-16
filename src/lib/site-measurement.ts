import { CONTACT_PHONE, WHATSAPP_NUMBER } from "./contact-numbers";

type Pixel = ((...args: unknown[]) => void) & {
  queue: unknown[][];
  callMethod?: (...args: unknown[]) => void;
  loaded: boolean;
  version: string;
  push: Pixel;
};
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: Pixel;
    _fbq?: Pixel;
  }
}
export const choiceKey = "hashvil-measurement-choice";
// The container is separate from the built-in GA4 measurement. Never load it for another property.
export const siteGoogle = { measurement: "G-1VE71EX5WP", container: "GTM-5NCWXRBF" };
type Action = "whatsapp_click" | "phone_click" | "questionnaire_complete" | "generate_lead";
type FormId = "contact" | "home" | "page" | "quote";
let activeId = "";
let lastPage = "";

// No form contents, answer choices or link URLs in the event payload.
export function measureAction(event: Action, formId?: FormId) {
  if (!activeId || window.self !== window.top || lastPage !== location.pathname) return;
  try {
    const stored = localStorage.getItem(choiceKey);
    if (stored && stored !== "allow") return;
  } catch {
    // Consent may only be available in memory for this page.
  }
  try {
    window.gtag?.("event", event, {
      send_to: activeId,
      page_location: location.origin + location.pathname,
      ...(formId ? { form_id: formId } : {}),
    });
  } catch {
    // Analytics must not block a contact or change a successful form receipt.
  }
}

export function measureLead(kind: "contact" | "quote") {
  if (!activeId) return;
  const path = location.pathname.replace(/\/+$/, "");
  measureAction(
    "generate_lead",
    kind === "quote" ? "quote" : !path ? "home" : path === "/contact" ? "contact" : "page",
  );
}

function onContactClick(event: MouseEvent) {
  if (event.defaultPrevented || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return;
  if (link.origin === "https://wa.me" && link.pathname === "/" + WHATSAPP_NUMBER)
    measureAction("whatsapp_click");
  else if (
    link.protocol === "tel:" &&
    [CONTACT_PHONE.replace(/-/g, ""), WHATSAPP_NUMBER].includes(link.pathname.replace(/\D/g, ""))
  )
    measureAction("phone_click");
}

function addScript(id: string, src: string, ready?: () => void) {
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.src = src;
  script.id = id;
  script.async = true;
  script.referrerPolicy = "strict-origin";
  if (ready) script.onload = ready;
  document.head.append(script);
}
function startTagManager() {
  if (activeId !== siteGoogle.measurement || document.getElementById("site-gtm")) return;
  (window.dataLayer ??= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
  addScript("site-gtm", "https://www.googletagmanager.com/gtm.js?id=" + siteGoogle.container);
}
let googleLoaded = false;
export function measure(
  cfg: { ga?: string | undefined; pixel?: string | undefined },
  choice: string,
  isPublic: boolean,
  path: string,
) {
  const allowed = choice === "allow" && isPublic && window.self === window.top;
  document.removeEventListener("click", onContactClick);
  if (!allowed || !cfg.ga) {
    if (activeId) {
      Object.assign(window, { ["ga-disable-" + activeId]: true });
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
    }
    activeId = "";
    lastPage = "";
  }
  if (cfg.ga) Object.assign(window, { ["ga-disable-" + cfg.ga]: !allowed });
  if (!allowed) {
    window.fbq?.("consent", "revoke");
    return;
  }
  if (cfg.ga) {
    document.addEventListener("click", onContactClick);
    const consentChanged = activeId !== cfg.ga;
    const pageChanged = activeId !== cfg.ga || lastPage !== path;
    activeId = cfg.ga;
    lastPage = path;
    const page = {
      page_location: location.origin + path,
      page_title: document.title,
      page_referrer: document.referrer.split(/[?#]/)[0],
    };
    const initialize = !window.gtag;
    if (!window.gtag) {
      window.dataLayer ??= [];
      window.gtag = function () {
        // gtag consumes the array-like arguments object used by Google’s loader.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };
      window.gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    } else if (consentChanged) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
    }
    if (pageChanged) {
      // Apply defaults before the loader starts. A config-only flag can miss its initial view.
      const defaults = {
        ...page,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      };
      window.gtag("set", defaults);
      if (initialize) window.gtag("js", new Date());
      window.gtag("config", cfg.ga, defaults);
      window.gtag("event", "page_view", { ...page, send_to: cfg.ga });
    }
    if (googleLoaded) startTagManager();
    else
      addScript("site-ga", "https://www.googletagmanager.com/gtag/js?id=" + cfg.ga, () => {
        googleLoaded = true;
        startTagManager();
      });
  }
  if (cfg.pixel) {
    if (!window.fbq) {
      const pixel = ((...args: unknown[]) =>
        pixel.callMethod ? pixel.callMethod(...args) : pixel.queue.push(args)) as Pixel;
      pixel.queue = [];
      pixel.push = pixel;
      pixel.loaded = true;
      pixel.version = "2.0";
      window.fbq = window._fbq = pixel;
      pixel("set", "autoConfig", false, cfg.pixel);
      pixel("init", cfg.pixel);
      addScript("site-meta", "https://connect.facebook.net/en_US/fbevents.js");
    }
    window.fbq("consent", "grant");
    window.fbq("track", "PageView");
  }
}
