import type { PublicConfig } from "@/lib/cms";
import { destinationGuides, type GuideSlug } from "@/lib/destination-guides";
import { destinationBySlug } from "@/lib/destinations";
import type { LibraryDoc } from "@/lib/library";
import { breadcrumbData, structuredData } from "@/lib/navigation-meta";
import { managedMeta } from "@/lib/public-meta";
import { faqSchema } from "@/lib/treks/itineraries";

export function destinationQuestions(slug: GuideSlug, doc?: LibraryDoc) {
  return (doc?.presentation?.faq ?? destinationGuides[slug].faq).filter(
    (q) => q.question.trim() && q.answer.trim(),
  );
}

export function destinationHead(slug: GuideSlug, cms?: PublicConfig, doc?: LibraryDoc) {
  const { name, image, to } = destinationBySlug(slug);
  const guide = destinationGuides[slug];
  const faq = destinationQuestions(slug, doc);
  return {
    ...managedMeta(cms, guide.metaTitle, guide.description, to, "website", image),
    scripts: [
      breadcrumbData("destinations", slug, name),
      ...(faq.length ? [structuredData(faqSchema(faq))] : []),
    ],
  };
}
