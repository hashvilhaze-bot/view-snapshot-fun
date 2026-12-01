import { smallJson, teamRpc } from "./team-api.server";

export async function submitForm(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (request.method !== "POST")
    return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403, headers });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415, headers });
  try {
    const body = await smallJson(request, 36000);
    return teamRpc(
      null,
      request.headers.get("x-form-receipt") === "1" ? "cms_form_receipt" : "cms_submit_lead",
      body,
    );
  } catch (e) {
    return new Response(null, { status: e instanceof RangeError ? 413 : 400, headers });
  }
}
