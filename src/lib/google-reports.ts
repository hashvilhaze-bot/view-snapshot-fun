import type { Integrations } from "./cms";

export const events = [
  "generate_lead",
  "whatsapp_click",
  "phone_click",
  "questionnaire_complete",
] as const;
export type Metric = "views" | "sessions" | "clicks" | "impressions" | (typeof events)[number];
type Counts = Partial<Record<Metric, number>>;
export type Daily = Counts & { date: string };
export type Traffic = {
  pages: Record<string, Counts>;
  ga: boolean;
  search: boolean;
  daily: Daily[];
  errors: string[];
};

type GaRow = { dimensionValues: { value: string }[]; metricValues: { value: string }[] };
type SearchRow = { keys: [string]; clicks: number; impressions: number };

export function reportDates(days: number, now = new Date()) {
  // Choose calendar dates in the property's timezone, even around midnight and DST changes.
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(now);
  const end = Date.parse(today);
  return Array.from({ length: days * 2 }, (_, i) =>
    new Date(end - (2 * days - i) * 86400000).toISOString().slice(0, 10),
  );
}

export async function fetchReports(
  cfg: Integrations,
  token: string,
  days: number,
  trends: boolean,
  signal: AbortSignal,
): Promise<Traffic> {
  const dates = reportDates(days);
  const daily: Daily[] = trends ? dates.map((date) => ({ date })) : [];
  const byDate = new Map(daily.map((row) => [row.date, row]));
  const pages: Traffic["pages"] = Object.create(null);
  const errors: string[] = [];
  const startDate = dates[days]!,
    endDate = dates.at(-1)!;
  async function post<Row>(url: string, body: object) {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    });
    if (!response.ok) throw new Error("Google " + response.status);
    const json = (await response.json()) as { rows?: Row[] };
    return json.rows ?? [];
  }
  function gaQuery(dimensions: string[], metrics: string[], start: string, extra: object = {}) {
    return post<GaRow>(
      "https://analyticsdata.googleapis.com/v1beta/properties/" + cfg.property + ":runReport",
      {
        dateRanges: [{ startDate: start, endDate }],
        dimensions: dimensions.map((name) => ({ name })),
        metrics: metrics.map((name) => ({ name })),
        limit: "10000",
        ...extra,
      },
    );
  }
  function searchQuery(dimension: string, start: string) {
    return post<SearchRow>(
      "https://www.googleapis.com/webmasters/v3/sites/" +
        encodeURIComponent(cfg.searchProperty!) +
        "/searchAnalytics/query",
      { startDate: start, endDate, dimensions: [dimension], rowLimit: 25000, dataState: "final" },
    );
  }
  async function read(enabled: boolean, label: string, fn: () => Promise<void>) {
    if (!enabled) return false;
    try {
      await fn();
      return true;
    } catch {
      if (!signal.aborted) errors.push(label);
      return false;
    }
  }
  function gaDay(row: GaRow) {
    return byDate.get(row.dimensionValues[0]!.value.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"));
  }
  const [ga, search, traffic, actions, visibility] = await Promise.all([
    read(!!cfg.property, "צפיות לפי עמוד", async () => {
      for (const row of await gaQuery(["pagePath"], ["screenPageViews"], startDate)) {
        const page = (pages[row.dimensionValues[0]!.value] ??= {});
        page.views = Number(row.metricValues[0]!.value);
      }
    }),
    read(!!cfg.searchProperty, "חיפוש לפי עמוד", async () => {
      for (const row of await searchQuery("page", startDate)) {
        const page = (pages[new URL(row.keys[0]).pathname] ??= {});
        page.clicks = (page.clicks ?? 0) + row.clicks;
        page.impressions = (page.impressions ?? 0) + row.impressions;
      }
    }),
    read(trends && !!cfg.property, "ביקורים וצפיות", async () => {
      for (const row of await gaQuery(["date"], ["screenPageViews", "sessions"], dates[0]!)) {
        const day = gaDay(row);
        if (day) {
          day.views = Number(row.metricValues[0]!.value);
          day.sessions = Number(row.metricValues[1]!.value);
        }
      }
    }),
    read(trends && !!cfg.property, "פעולות באתר", async () => {
      for (const row of await gaQuery(["date", "eventName"], ["eventCount"], dates[0]!, {
        dimensionFilter: {
          filter: { fieldName: "eventName", inListFilter: { values: events, caseSensitive: true } },
        },
      })) {
        const day = gaDay(row);
        const event = events.find((key) => key === row.dimensionValues[1]!.value);
        if (day && event) day[event] = Number(row.metricValues[0]!.value);
      }
    }),
    read(trends && !!cfg.searchProperty, "מגמות בחיפוש", async () => {
      // A two-year comparison is outside the Search Console reporting window.
      for (const row of await searchQuery("date", days === 365 ? startDate : dates[0]!)) {
        const day = byDate.get(row.keys[0]);
        if (day) {
          day.clicks = row.clicks;
          day.impressions = row.impressions;
        }
      }
    }),
  ]);
  // An unavailable source must never look like a zero. Keep days without readings as gaps.
  for (const day of daily) {
    if (!traffic) {
      delete day.views;
      delete day.sessions;
    }
    if (!visibility) {
      delete day.clicks;
      delete day.impressions;
    }
    for (const event of events) {
      if (!actions) delete day[event];
      else if (day.views !== undefined) day[event] ??= 0;
    }
  }
  return { ga, search, daily, pages, errors };
}
