import { z } from "zod";
import { safeAddress } from "./safe-address";

export const inkColors = { ink: "#1c3446", accent: "#a64d19", muted: "#526577" } as const;
export const spanSchema = z
  .object({
    text: z.string().max(5000),
    bold: z.boolean().optional(),
    italic: z.boolean().optional(),
    underline: z.boolean().optional(),
    href: z
      .string()
      .max(1800)
      .refine((v) => safeAddress(v))
      .optional(),
    color: z
      .union([z.enum(["ink", "accent", "muted"]), z.string().regex(/^#[0-9a-f]{6}$/i)])
      .optional(),
    size: z.enum(["small", "large", "larger"]).optional(),
  })
  .strict();
export type RichSpan = z.infer<typeof spanSchema>;
export const headingLevel = z.enum(["h2", "h3", "h4", "h5", "h6"]);
export type HeadingLevel = z.infer<typeof headingLevel>;
export const inlineText = z.array(spanSchema).max(1500);
export const inlineFields = z.record(z.string(), inlineText);
export type InlineFields = z.infer<typeof inlineFields>;
export const textOf = (runs: RichSpan[]) => runs.map((run) => run.text).join("");
export const spanColor = (color: string) =>
  inkColors[color as keyof typeof inkColors] ?? (/^#[0-9a-f]{6}$/i.test(color) ? color : undefined);
export const textSizes = { small: ".85em", large: "1.25em", larger: "1.5em" };
export function storedRuns(text: string, runs?: RichSpan[] | null) {
  return runs && textOf(runs) === text ? runs : undefined;
}
export function formattedLines(text: string, runs?: RichSpan[]) {
  const lines: RichSpan[][] = [[]];
  for (const run of storedRuns(text, runs) ?? [{ text }]) {
    run.text.split("\n").forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ ...run, text: part });
    });
  }
  return lines
    .map((line) => ({ text: textOf(line), runs: line }))
    .filter((line) => line.text.trim());
}
export function journalRuns(text: string): RichSpan[] {
  return text.split("**").flatMap((part, i) =>
    part
      .split(/(\[[^\]]+\]\(\/[\w/-]+\))/g)
      .filter(Boolean)
      .map((value) => {
        const link = /^\[([^\]]+)\]\((\/[\w/-]+)\)$/.exec(value);
        return {
          text: link?.[1] ?? value,
          ...(i % 2 ? { bold: true } : {}),
          ...(link && safeAddress(link[2]!) ? { href: link[2]! } : {}),
        };
      }),
  );
}
