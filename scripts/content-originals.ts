import { articles, experiences, treks } from "../src/lib/content";
import { examples } from "../src/lib/treks/itineraries";
import { loadJournal } from "../src/lib/journal/load";
import { sitePages } from "../src/lib/site-pages";
import technical from "../src/lib/technical-pages.json";
import type { Kind, LibraryDoc } from "../src/lib/library";
import { DEFAULT_HOME } from "../src/lib/home-defaults";
export async function originals(
  fixed: Record<string, { title: string; lead: string; kicker: string }>,
) {
  const entries: { kind: Kind; doc: LibraryDoc }[] = [];
  const base = (
    kind: Kind,
    path: string,
    title: string,
    summary: string,
  ): { kind: Kind; doc: LibraryDoc } => ({
    kind,
    doc: { title, summary, path, fields: {}, stages: [], sections: [], extensions: [], seo: {} },
  });
  const section = (blocks: string[], title = "", id = "body") => ({ id, title, blocks });
  for (const t of treks) {
    const x = examples[t.slug]!,
      e = base("trek", "/treks/" + t.slug, t.name, x.description);
    Object.assign(e.doc, {
      fields: {
        altitude: x.altitude,
        difference: x.difference,
        fit: t.fit,
        notFor: t.notFor,
        character: t.character,
        effortLabel: t.effortLabel,
        combine: t.combine.join("\n"),
        highlights: t.highlights.join("\n"),
        preparation: t.details.join("\n"),
        insight: t.surprise,
      },
      stages: x.stages,
      extensions: x.extensions,
    });
    entries.push(e);
  }
  for (const a of articles) {
    const j = await loadJournal(a.slug),
      e = base("article", "/knowledge/" + a.slug, a.title, a.summary);
    e.doc.fields = { kicker: a.kicker, category: a.category, quickAnswer: a.quickAnswer ?? "" };
    e.doc.sections = j ? [section(j.intro, "", "intro"), ...j.sections] : [section(a.body)];
    entries.push(e);
  }
  for (const x of experiences) {
    const e = base("experience", "/experiences/" + x.slug, x.name, x.intro);
    e.doc.fields = { kicker: x.kicker, teaser: x.teaser, combine: x.combine, surprise: x.surprise };
    e.doc.sections = [section(x.details, "מה יש שם")];
    entries.push(e);
  }
  for (const p of sitePages.filter((p) => !entries.some((e) => e.doc.path === p.path))) {
    const tech = technical[p.path as keyof typeof technical];
    if (tech) {
      const e = base("page", p.path, tech.title, tech.summary);
      e.doc.fields = { kicker: tech.kicker };
      e.doc.sections = tech.sections;
      entries.push(e);
      continue;
    }
    const item = fixed[p.path];
    if (!item) throw Error("Missing original: " + p.path);
    const k = ["/nepal", "/destinations/bhutan", "/destinations/tibet"].includes(p.path)
      ? "destination"
      : "page";
    const e = base(k, p.path, item.title, item.lead);
    e.doc.fields = { kicker: item.kicker };
    if (p.path === "/") {
      const { intro, ...fields } = DEFAULT_HOME;
      e.doc.fields = fields;
      e.doc.summary = intro;
      e.doc.title = [fields.titleStart, fields.titleAccent, fields.titleEnd]
        .filter(Boolean)
        .join(" ");
    }
    entries.push(e);
  }
  return entries;
}
