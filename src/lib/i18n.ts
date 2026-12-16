/**
 * Language infrastructure.
 *
 * Hebrew (RTL) is and stays the default. English (LTR) plumbing is complete —
 * locale type, direction, dictionary, resolver, document attributes — but it is
 * intentionally NOT exposed in the UI: `ENGLISH_ENABLED` is false, so no
 * language switcher renders and `?lang=en` is ignored. This avoids shipping a
 * half-translated site. When the English copy is ready, flip ENGLISH_ENABLED to
 * true and fill the `en` side of the dictionary.
 */

export type Locale = "he" | "en";

export const DEFAULT_LOCALE: Locale = "he";

/** Flip to true only when the full English copy exists. */
export const ENGLISH_ENABLED = false;

export const LOCALES: Locale[] = ["he", "en"];

export const LOCALE_DIR: Record<Locale, "rtl" | "ltr"> = { he: "rtl", en: "ltr" };

export const LOCALE_LABEL: Record<Locale, string> = { he: "עברית", en: "English" };

/** UI shell strings. Page content lives in content.ts and is Hebrew-only for now. */
export const dictionary = {
  he: {
    "nav.home": "דף הבית",
    "nav.menu": "תפריט",
    "nav.close": "סגירה",
    "cta.writeOhad": "כתבו לי בוואטסאפ",
    "nav.nepal": "נפאל",
    "nav.destinations": "יעדים",
    "nav.allDestinations": "כל היעדים",
    "nav.treks": "טרקים ומסלולים",
    "nav.experiences": "חוויות",
    "nav.match": "מה מתאים לי?",
    "nav.knowledge": "מרכז ידע",
    "nav.quote": "בקשת הצעה",
    "nav.about": "קצת עליי",
    "nav.contact": "צור קשר",
    "auth.signIn": "התחברות",
    "auth.signOut": "התנתקות",
    "auth.profile": "האזור האישי",
    "cta.talk": "בואו נדבר",
    "cta.knowAlready": "כבר יודעים?",
    "footer.onSite": "באתר",
    "footer.talkToUs": "דברו איתי",
    "footer.whatsapp": "וואטסאפ",
  },
  en: {
    "nav.home": "Home",
    "nav.menu": "Menu",
    "nav.close": "Close",
    "cta.writeOhad": "Message me on WhatsApp",
    "nav.nepal": "Nepal",
    "nav.destinations": "Destinations",
    "nav.allDestinations": "All destinations",
    "nav.treks": "Treks and routes",
    "nav.experiences": "Experiences",
    "nav.match": "What suits me?",
    "nav.knowledge": "Knowledge hub",
    "nav.quote": "Request a quote",
    "nav.about": "About me",
    "nav.contact": "Contact",
    "auth.signIn": "Sign in",
    "auth.signOut": "Sign out",
    "auth.profile": "My area",
    "cta.talk": "Let's talk",
    "cta.knowAlready": "Already know?",
    "footer.onSite": "On this site",
    "footer.talkToUs": "Talk to me",
    "footer.whatsapp": "WhatsApp",
  },
} as const;

export type TranslationKey = keyof (typeof dictionary)["he"];

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "he" || value === "en";
}

/**
 * The active locale. Always Hebrew while English is disabled, so SSR and the
 * client never disagree.
 */
export function resolveLocale(requested?: string | null): Locale {
  if (!ENGLISH_ENABLED) return DEFAULT_LOCALE;
  return isLocale(requested) ? requested : DEFAULT_LOCALE;
}

export function translate(locale: Locale, key: TranslationKey): string {
  return dictionary[locale][key] ?? dictionary[DEFAULT_LOCALE][key];
}

/** Convenience translator bound to one locale. */
export function translator(locale: Locale) {
  return (key: TranslationKey) => translate(locale, key);
}

export function documentAttrs(locale: Locale) {
  return { lang: locale, dir: LOCALE_DIR[locale] };
}
