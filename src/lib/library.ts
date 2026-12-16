import { PUBLIC_ORIGIN } from "./public-meta";
import { editorialBlock } from "./editorial-blocks";
import { headingLevel, inlineText, inlineFields } from "./inline-text";
import { z } from "zod";
import { presentationSchema } from "./page-presentation";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export const kindSchema = z.enum(["trek", "article", "experience", "destination", "page"]);
export type Kind = z.infer<typeof kindSchema>;
export const kindNames: Record<Kind, string> = {
  trek: "טרקים",
  article: "מאמרים",
  experience: "חוויות",
  destination: "יעדים",
  page: "עמודים",
};
export const singular: Record<Kind, string> = {
  trek: "טרק",
  article: "מאמר",
  experience: "חוויה",
  destination: "יעד",
  page: "עמוד",
};
export const prefixes: Record<Kind, string> = {
  trek: "/treks/",
  article: "/knowledge/",
  experience: "/experiences/",
  destination: "/destinations/",
  page: "/",
};
export const fieldLabels: Record<Kind, Record<string, string>> = {
  trek: {
    walkingDays: "ימי הליכה במסלול המוצע",
    totalDays: "סך ימי המסלול",
    effortLabel: "רמת הקושי",
    altitude: "גובה מרבי",
    character: "אופי המסלול",
    fit: "למי המסלול מתאים",
    notFor: "למי פחות מתאים",
    highlights: "רגעים בולטים",
    insight: "שווה לדעת",
    preparation: "מה דורש היערכות",
    combine: "מה גמיש בתכנון",
    difference: "איך הדרך יכולה להיראות",
  },
  article: { kicker: "כיתוב מקדים", category: "קטגוריה", quickAnswer: "תשובה קצרה" },
  experience: {
    kicker: "כיתוב מקדים",
    teaser: "תקציר לכרטיס",
    surprise: "שווה לדעת",
    combine: "אפשרויות שילוב",
  },
  destination: { kicker: "כיתוב מקדים" },
  page: { kicker: "כיתוב מקדים" },
};
const stage = z.object({
  id: z.string(),
  start: z.string(),
  end: z.string(),
  time: z.string(),
  story: z.string(),
  startElevation: z
    .string()
    .regex(/^\d{0,4}$/)
    .optional(),
  maxElevation: z
    .string()
    .regex(/^\d{0,4}$/)
    .optional(),
  kind: z.enum(["walk", "acclimatization", "transfer"]),
});
const seo = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  canonical: z.string().optional(),
  image: z.string().optional(),
  noindex: z.boolean().optional(),
  focus: z.string().optional(),
});
export const docSchema = z.object({
  postKind: kindSchema.optional(),
  presentation: presentationSchema.optional(),
  title: z.string(),
  path: z.string(),
  summary: z.string(),
  summaryRich: inlineText.optional(),
  fieldFormats: inlineFields.optional(),
  stageFormats: z.record(z.string(), inlineFields).optional(),
  extensionFormats: z.array(inlineFields.nullable()).optional(),
  fields: z.record(z.string(), z.string()),
  sections: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      level: headingLevel.optional(),
      formats: z.array(inlineText.nullable()).optional(),
      blocks: z.array(
        z.union([
          z.string(),
          z.object({ heading: z.string(), level: headingLevel.optional() }),
          editorialBlock,
        ]),
      ),
    }),
  ),
  stages: z.array(stage),
  extensions: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      timing: z.string(),
      stages: z.array(z.string()).optional(),
    }),
  ),
  seo,
});
export type LibraryDoc = z.infer<typeof docSchema>;
export function emptyDoc(kind: Kind): LibraryDoc {
  return {
    title: "",
    path: prefixes[kind],
    summary: "",
    fields: {},
    sections: [],
    stages: [],
    extensions: [],
    seo: {},
  };
}
export function changePostKind(doc: LibraryDoc, kind: Kind): LibraryDoc {
  const slug = doc.path.split("/").pop() ?? "",
    path = prefixes[kind] + slug;
  let sections = doc.sections;
  if (
    kind === "article" &&
    !sections.some((s) => s.blocks.some((b) => typeof b === "string" && b.trim()))
  ) {
    const content = doc.stages
      .filter((s) => s.story.trim())
      .map((s, i) => ({
        id: crypto.randomUUID(),
        title: "יום " + (i + 1) + " · " + s.start + " עד " + s.end,
        blocks: [s.story],
      }));
    sections = [
      ...sections,
      ...(content.length
        ? content
        : doc.summary
          ? [{ id: crypto.randomUUID(), title: "", blocks: [doc.summary] }]
          : []),
    ];
  }
  const seo = { ...doc.seo };
  if (seo.canonical === PUBLIC_ORIGIN + doc.path) delete seo.canonical;
  return { ...doc, path, postKind: kind, sections, seo };
}
const rowSchema = z.object({
  id: z.string(),
  kind: kindSchema,
  title: z.string(),
  summary: z.string(),
  path: z.string(),
  revision: z.number(),
  live: z.number().nullable(),
  trashed: z.boolean(),
  source: z.string().nullable(),
  updated: z.string(),
});
export type LibraryRow = z.infer<typeof rowSchema>;
export const entrySchema = z.object({
  kind: kindSchema,
  doc: docSchema,
  published: docSchema.nullable(),
  source: z.string().nullable(),
  revision: z.number(),
  live: z.number().nullable(),
  trashed: z.boolean(),
  history: z.array(
    z.object({
      revision: z.number(),
      action: z.string(),
      at: z.string(),
      actor: z.string().nullable(),
    }),
  ),
});
export type Entry = z.infer<typeof entrySchema>;
export const actionNames: Record<string, string> = {
  draft: "שמירת טיוטה",
  publish: "פרסום",
  trash: "העברה לסל",
  recover: "החזרה מהסל",
  restore: "שחזור לטיוטה",
  unpublish: "הסרה מפרסום",
  original: "תוכן מקורי",
};
export async function libraryRows() {
  const { data, error } = await supabase.rpc("library_read", { item_id: null });
  if (error) throw error;
  const rows = rowSchema.array().parse(data);
  const { destinationRow } = await import("./destination-guides");
  return rows.map(destinationRow);
}
async function guideFor(kind: Kind) {
  if (kind === "experience") return (await import("./experience-guides")).includeExperienceGuide;
  if (kind === "destination") return (await import("./destination-guides")).includeDestinationGuide;
  return null;
}
export async function libraryEntry(id: string) {
  const { data, error } = await supabase.rpc("library_read", { item_id: id });
  if (error) throw error;
  const entry = entrySchema.parse(data);
  const includeGuide = await guideFor(entry.kind);
  if (!includeGuide) return entry;
  return {
    ...entry,
    doc: includeGuide(entry.doc, entry.source),
    published: entry.published && includeGuide(entry.published, entry.source),
  };
}
export async function writeEntry(
  id: string,
  kind: Kind,
  expected: number,
  op: string,
  doc: LibraryDoc | null,
  version?: number,
) {
  const { data, error } = await supabase.rpc("library_write", {
    item_id: id,
    item_kind: kind,
    expected,
    operation: op,
    payload: (doc ? docSchema.parse(doc) : null) as Json,
    restore_revision: version ?? null,
  });
  if (error) throw error;
  return data;
}
const publicationSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("hidden") }),
  z.object({ state: z.literal("redirect"), path: z.string() }),
  z.object({
    state: z.literal("published"),
    kind: kindSchema,
    source: z.string().nullable(),
    doc: docSchema,
  }),
]);
export type Publication = z.infer<typeof publicationSchema>;
export async function publicEntry(path: string) {
  const { data, error } = await supabase
    .rpc("library_public", { address: path })
    .abortSignal(AbortSignal.timeout(3000));
  if (error) throw error;
  const entry = publicationSchema.nullable().parse(data);
  if (entry?.state !== "published") return entry;
  const includeGuide = await guideFor(entry.kind);
  return includeGuide ? { ...entry, doc: includeGuide(entry.doc, entry.source) } : entry;
}

export const librarySearch = (v: Record<string, unknown>) =>
  ({
    kind: kindSchema.safeParse(v["kind"]).data,
    id:
      typeof v["id"] === "string" && (/^[0-9a-f-]{36}$/.test(v["id"]) || v["id"] === "new")
        ? v["id"]
        : undefined,
    copy:
      typeof v["copy"] === "string" && /^[0-9a-f-]{36}$/.test(v["copy"]) ? v["copy"] : undefined,
    panel:
      v["panel"] === "visual" ||
      v["panel"] === "seo" ||
      v["panel"] === "preview" ||
      v["panel"] === "history"
        ? v["panel"]
        : undefined,
    state:
      v["state"] === "trash" || v["state"] === "draft" || v["state"] === "published"
        ? v["state"]
        : undefined,
  }) as {
    kind?: Kind | undefined;
    id?: string | undefined;
    copy?: string | undefined;
    panel?: "visual" | "seo" | "preview" | "history" | undefined;
    state?: undefined | "trash" | "draft" | "published";
  };
export type LibrarySearch = ReturnType<typeof librarySearch>;
