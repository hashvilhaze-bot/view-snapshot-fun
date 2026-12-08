import panoramaSmall from "@/assets/pilot/pokhara-hills-3-480.webp.asset.json";
import panoramaLarge from "@/assets/pilot/pokhara-hills-3-960.webp.asset.json";
import { galleries } from "@/lib/galleries";
export const homePhotos = [
  { photo: galleries["pokhara-hills"]?.[2], small: panoramaSmall.url, large: panoramaLarge.url },
  {
    photo: galleries["villages"]?.[1],
    small: "/travel-images/kitchen-480.webp",
    large: "/travel-images/kitchen-960.webp",
  },
  {
    photo: galleries["kathmandu"]?.[2],
    small: "/travel-images/momo-480.webp",
    large: "/travel-images/momo-960.webp",
  },
  {
    photo: galleries["villages"]?.[2],
    small: "/travel-images/terrace-480.webp",
    large: "/travel-images/terrace-960.webp",
  },
].flatMap(({ photo, small, large }) =>
  photo ? [{ ...photo, src: large, srcSet: `${small} 480w, ${large} 960w` }] : [],
);
