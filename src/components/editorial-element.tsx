import type { EditorialBlock } from "@/lib/editorial-blocks";
export function EditorialElement({ block: b }: { block: EditorialBlock }) {
  switch (b.type) {
    case "image":
      return b.src ? (
        <figure className="story-media" data-media-size={b.size}>
          <img src={b.src} alt={b.alt} loading="lazy" decoding="async" />
          {b.caption && <figcaption>{b.caption}</figcaption>}
        </figure>
      ) : null;
    case "video":
      return b.src ? (
        <figure className="story-media" data-media-size={b.size}>
          <video
            controls
            playsInline
            preload="metadata"
            src={b.src}
            aria-label={b.title || "סרטון"}
          />
          {b.title && <figcaption>{b.title}</figcaption>}
          {b.transcript && (
            <details>
              <summary>תמליל הסרטון</summary>
              <p>{b.transcript}</p>
            </details>
          )}
        </figure>
      ) : null;
    case "quote":
      return b.text ? (
        <blockquote className="story-quote">
          <p>{b.text}</p>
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
