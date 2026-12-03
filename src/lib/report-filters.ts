import { formScopeName } from "./form-actions";
import { pageName } from "./site-pages";

export const reportGroups = {
  channel: "מקור הגעה",
  form: "טופס",
  origin_page: "עמוד מפנה",
  form_page: "עמוד השליחה",
  campaign: "קמפיין",
};
type ReportGroup = keyof typeof reportGroups;
export type ReportPeriod = { days?: number; by?: ReportGroup };
export type LeadSearch = ReportPeriod & { value?: string; won?: true; due?: string };

export function reportPeriod(search: Record<string, unknown>): ReportPeriod {
  const days = Number(search["days"]);
  const by = search["by"];
  return {
    ...([7, 30, 90, 365].includes(days) && { days }),
    ...(typeof by === "string" && Object.hasOwn(reportGroups, by) && { by: by as ReportGroup }),
  };
}
export function leadSearch(search: Record<string, unknown>): LeadSearch {
  const period = reportPeriod(search);
  const value = search["value"];
  if (period.days && period.by && typeof value === "string" && value.length <= 240) {
    return { ...period, value, ...(search["won"] === true && { won: true }) };
  }
  return search["due"] === "today" ? { due: "today" } : {};
}
export function reportGroupLabel(
  by: ReportGroup,
  value: string,
  library: Parameters<typeof pageName>[1],
) {
  if (!value) return "לא ידוע";
  if (by === "origin_page" || by === "form_page") return pageName(value, library);
  if (by === "form") return formScopeName(value);
  return by === "channel" && value === "direct" ? "ישיר" : value;
}
