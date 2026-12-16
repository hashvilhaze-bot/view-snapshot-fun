import { embedVideo, resolvedRatio } from "@/lib/video-source";
import type { RichSpan } from "@/lib/inline-text";
import { FormattedText } from "./formatted-text";
import type { EditorialBlock } from "@/lib/editorial-blocks";
export function EditorialElement({
  block: b,
  formats,
}: {
  block: EditorialBlock;
  formats?: RichSpan[] | null | undefined;
}) {
  switch (b.type) {
    case "image":
      return b.src ? (
        <figure className="story-media" data-media-size={b.size}>
          <img src={b.src} alt={b.alt} loading="lazy" decoding="async" />
          {b.caption && (
            <figcaption>
              <FormattedText text={b.caption} runs={formats} />
            </figcaption>
          )}
        </figure>
      ) : null;
    case "video": {
      const embed = embedVideo(b.src);
      const ratio = resolvedRatio(b.src, b.ratio);
      return b.src ? (
        <figure className="story-media" data-media-size={b.size}>
          {embed ? (
            <iframe
              className="site-video"
              data-original-video={b.src}
              data-ratio={ratio}
              loading="lazy"
              allowFullScreen
              allow="fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              title={b.title || "סרטון " + embed.provider}
              src={embed.url}
            />
          ) : (
            <video
              className="site-video"
              data-ratio={ratio}
              controls
              playsInline
              preload="metadata"
              src={b.src}
              aria-label={b.title || "סרטון"}
            />
          )}
          {b.title && <figcaption>{b.title}</figcaption>}
          {b.transcript && (
            <details>
              <summary>תמליל הסרטון</summary>
              <p>
                <FormattedText text={b.transcript} runs={formats} />
              </p>
            </details>
          )}
        </figure>
      ) : null;
    }
    case "quote":
      return b.text ? (
        <blockquote className="story-quote">
          <p>
            <FormattedText text={b.text} runs={formats} />
          </p>
          {b.credit && <cite>{b.credit}</cite>}
        </blockquote>
      ) : null;
    case "button":
      return b.href && b.label ? (
        <p>
          <a className="p-btn p-btn-primary" href={b.href}>
            {b.label}
          </a>
        </p>
      ) : null;
  }
}
