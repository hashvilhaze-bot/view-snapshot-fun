const key = "hashvil.form-origin.v1";
type Visit = {
  current: string;
  previous: string;
  channel: string;
  landing?: string;
  campaign?: Record<string, string>;
};
function publicPath(value?: string) {
  return value &&
    /^\/[a-z0-9/-]{0,239}$/.test(value) &&
    !/^\/(admin(?:-5452)?|profile|api|auth|pilot|design-guide)(\/|$)/.test(value)
    ? value
    : "";
}
let memory: Visit | undefined;
function read(): Visit | undefined {
  try {
    return memory ?? JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return memory;
  }
}
export function observePage(path: string) {
  if (!publicPath(path)) return;
  const old = read();
  const params = new URLSearchParams(location.search);
  const tags: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
    const value = params.get(k)?.trim();
    if (value && /^[\p{L}\p{N}_. -]{1,100}$/u.test(value)) tags[k] = value;
  }
  let ref: URL | undefined;
  try {
    if (document.referrer) ref = new URL(document.referrer);
  } catch {
    /* Missing referrer. */
  }
  const reloaded =
    (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
      ?.type === "reload";
  const external =
    !memory && !(reloaded && old) && ref && ref.origin !== location.origin ? ref.hostname : "";
  const newCampaign = Object.keys(tags).length > 0;
  const channel = newCampaign
    ? tags["utm_source"] || external || "campaign"
    : external || old?.channel || "direct";
  const previous = external
    ? ""
    : old?.current === path
      ? old.previous
      : old?.current || (ref?.origin === location.origin ? ref.pathname : "");
  memory = {
    current: path,
    previous: publicPath(previous),
    channel,
    landing:
      newCampaign || external ? path : publicPath(old?.landing) || publicPath(old?.current) || path,
    campaign: newCampaign ? tags : external ? {} : (old?.campaign ?? {}),
  };
  try {
    sessionStorage.setItem(key, JSON.stringify(memory));
  } catch {
    /* This tab can keep attribution in memory. */
  }
}
export function formAttribution() {
  observePage(location.pathname);
  return {
    origin_path: publicPath(memory?.previous) || location.pathname,
    source_channel: memory?.channel?.slice(0, 120).replace(/[^\p{L}\p{N}_.:/ -]/gu, "") || "direct",
    attribution: {
      form_page: location.pathname,
      landing_page: publicPath(memory?.landing) || location.pathname,
      campaign: memory?.campaign ?? {},
    },
  };
}
