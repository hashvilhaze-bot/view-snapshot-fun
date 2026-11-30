import { FormattedText } from "./formatted-text";
import { FaqList } from "@/components/renewed/faq";
import type { Presentation, Picture } from "@/lib/page-presentation";
export function LivePhoto({ photo }: { photo: Picture }) {
  return (
    <figure className="cms-photo" data-media-size={photo.size}>
      <img
        src={photo.src}
        alt={photo.decorative ? "" : photo.alt}
        title={photo.title || undefined}
        aria-description={photo.description || undefined}
      />
      {(photo.caption || photo.credit || photo.license) && (
        <figcaption>
          <FormattedText text={photo.caption} runs={photo.captionRich} />{" "}
          {photo.source ? <a href={photo.source}>{photo.credit}</a> : photo.credit}{" "}
          {photo.licenseUrl ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license}
        </figcaption>
      )}
    </figure>
  );
}
export function LivePageParts({ settings }: { settings: Presentation }) {
  const questions = settings.faq?.filter((q) => q.question.trim() && q.answer.trim()) ?? [],
    photos = settings.gallery?.filter((p) => p.src) ?? [];
  return (
    <>
      {photos.length > 0 && (
        <section className="site-frame p-section" data-content-control="gallery">
          <h2 className="p-h2">גלריית תמונות</h2>
          <div className="archive-grid">
            {photos.map((p) => (
              <LivePhoto key={p.id} photo={p} />
            ))}
          </div>
        </section>
      )}
      {questions.length > 0 && (
        <section className="site-frame p-section" data-content-control="faq">
          <h2 className="p-h2">שאלות ותשובות</h2>
          <FaqList
            items={questions.map((q) => ({
              ...q,
              answer: <FormattedText text={q.answer} runs={q.answerRich} />,
            }))}
          />
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: questions.map((q) => ({
                "@type": "Question",
                name: q.question,
                acceptedAnswer: { "@type": "Answer", text: q.answer },
              })),
            }).replaceAll("<", "\\u003c")}
          </script>
        </section>
      )}
    </>
  );
}
