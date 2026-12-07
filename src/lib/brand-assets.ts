import original from "@/assets/hashvil-haze-logo.png.asset.json";

export const logoUrl = "/brand/hashvil-logo.svg";
export const lightLogoUrl = "/brand/hashvil-logo-light.svg";
export const symbolUrl = "/brand/hashvil-symbol.svg";

export function brandLogo(configured?: string, onDark = false) {
  if (configured && configured !== original.url && configured !== logoUrl) return configured;
  return onDark ? lightLogoUrl : logoUrl;
}

export function brandIcon(configured?: string) {
  if (!configured || configured === "/favicon.png" || configured === symbolUrl) {
    return symbolUrl + "?v=2";
  }
  return configured;
}
