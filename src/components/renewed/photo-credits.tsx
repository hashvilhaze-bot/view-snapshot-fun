import { magnificPhotos } from "@/lib/magnific-photos";
import { gosaikundaCredit, khopraCredit } from "@/lib/treks/photo-credits";
import { journalPhotos } from "@/lib/journal/photos";

export function PhotoCredits() {
  return (
    <details className="p-photo-credits">
      <summary>קרדיטים לצילומים</summary>
      <ul>
        {[...Object.values(journalPhotos), gosaikundaCredit, khopraCredit].map((photo) => (
          <li key={photo.source}>
            <a href={photo.source}>{photo.name}</a> של <bdi>{photo.author}</bdi>
            {" · "}
            <a href={photo.licenseUrl}>
              <bdi>{photo.license}</bdi>
            </a>
          </li>
        ))}
        {magnificPhotos.map((photo) => (
          <li key={photo.source}>
            <a href={photo.source}>{photo.name}</a>{photo.author && <> · <bdi>{photo.author}</bdi></>} · Magnific
          </li>
        ))}
      </ul>
      <p>התמונות המסומנות ״המחשה״ נוצרו בבינה מלאכותית עבור האתר.</p>
      <p>הצילומים הותאמו בגודל ובחיתוך לתצוגה באתר.</p>
    </details>
  );
}
