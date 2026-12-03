import { smallJson, teamRpc } from "./team-api.server";
import { formTrap } from "./form-trap";

// Cloudflare supplies CF-Connecting-IP on this site's worker. If it is missing,
// use a shared bucket rather than trusting a forwarding header from the visitor.
const minute = 60_000;
const requests = new Map<string, { expires: number; count: number }>();
let nextSweep = 0;

function retryAfter(request: Request) {
  const now = Date.now();
  if (now >= nextSweep) {
    for (const [key, bucket] of requests) if (bucket.expires <= now) requests.delete(key);
    nextSweep = now + minute;
  }
  const address = request.headers.get("cf-connecting-ip") ?? "";
  let key = /^[a-f0-9.:]{2,45}$/i.test(address) ? address : "shared";
  if (requests.size >= 4096 && !requests.has(key)) key = "overflow";
  let bucket = requests.get(key);
  if (!bucket || bucket.expires <= now) {
    bucket = { expires: now + minute, count: 0 };
    requests.set(key, bucket);
  }
  // Leave room for a family's forms and for the existing Turnstile receipt polling.
  if (bucket.count >= 60) return Math.ceil((bucket.expires - now) / 1000);
  bucket.count++;
  return 0;
}

export async function submitForm(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (request.method !== "POST")
    return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415, headers });
  const wait = retryAfter(request);
  if (wait)
    return new Response(null, {
      status: 429,
      headers: { ...headers, "Retry-After": String(wait) },
    });
  try {
    const body = await smallJson(request, 36000);
    if (!body || typeof body !== "object" || Array.isArray(body))
      return new Response(null, { status: 400, headers });
    const { [formTrap]: website, ...submission } = body;
    if (website !== undefined && website !== "") {
      return Response.json(
        request.headers.get("x-form-receipt") === "1" ? { redirect: "/thank-you" } : true,
        { headers },
      );
    }
    const response = await teamRpc(
      null,
      request.headers.get("x-form-receipt") === "1" ? "cms_form_receipt" : "cms_submit_lead",
      submission,
    );
    if (response.status === 429) response.headers.set("Retry-After", "600");
    return response;
  } catch (e) {
    return new Response(null, { status: e instanceof RangeError ? 413 : 400, headers });
  }
}
