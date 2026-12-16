import type { z } from "zod";
import { submittedFormName } from "./form-actions";
import { exportSchema, statuses } from "./cms";
export function downloadLeads(rows: z.infer<typeof exportSchema>) {
  const headers = [
    "מזהה",
    "תאריך קבלה",
    "סטטוס",
    "מטפל",
    "תאריך מעקב",
    "טופס",
    "עמוד מפנה",
    "עמוד השליחה",
    "ערוץ",
    "קמפיין",
    "שם",
    "טלפון",
    "מייל",
    "הודעה",
  ];
  const data = [
    headers,
    ...rows.map((r) => [
      r.id,
      r.created_at,
      statuses[r.status],
      r.assignee,
      r.follow_up,
      submittedFormName(r.form, r.attribution?.form_page, r.payload["source"]),
      r.origin_page,
      r.attribution?.form_page,
      r.channel,
      r.attribution?.campaign["utm_campaign"],
      r.payload["name"],
      r.payload["phone"],
      r.payload["email"],
      r.payload["note"],
    ]),
  ];
  downloadReport("leads", data);
}
export function downloadReport(name: string, data: (string | number | null | undefined)[][]) {
  function cell(value: number | string | null | undefined) {
    const raw = String(value ?? "");
    const plain = /^\s*[=+@-]|^[\t\r\n]/.test(raw) ? "'" + raw : raw;
    return '"' + plain.replaceAll('"', '""') + '"';
  }
  const url = URL.createObjectURL(
    new Blob(["\ufeff", data.map((r) => r.map(cell).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "hashvil-" + name + "-" + new Date().toISOString().slice(0, 10) + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
