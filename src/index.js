// Redirect www to the apex domain, handle form posts, then serve static assets from ./public.
//
// Forms: the attendee, partner, sponsor, speaker and leadership forms POST to /api/forms. The Worker checks the
// fields and forwards the submission as JSON to FORM_WEBHOOK_URL (set it with
// `npx wrangler secret put FORM_WEBHOOK_URL`, for example an n8n or Zapier webhook).
// Until that secret is set, the forms answer with a friendly "not open yet" message.

const FORMS = {
  attendee: { required: ["name", "email"], ok: "Thanks. We'll send you updates about OpenBuild Atlanta." },
  partner: { required: ["name", "email", "company"], ok: "Thanks. We'll be in touch about partnering." },
  sponsor: { required: ["name", "email", "company"], ok: "Thanks! The prospectus is on its way. If you checked founding partner, we'll also set up a 20-minute call." },
  leadership: { required: ["name", "email", "title", "organization"], ok: "Thanks. We'll be in touch about your Leadership Summit seat." },
  speaker: { required: ["name", "email", "summit", "theme", "type", "title", "about"], ok: "Thanks. Your proposal is in." },
};

const MAX_FIELD = 5000;
const FINGERPRINTED = /^\/(css\/site\.min\.[0-9a-f]{64}\.css|img\/[^/]+_hu_[0-9a-f]+\.webp|fonts\/[^/]+\.woff2)$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function reply(request, status, message) {
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  if (wantsJson) {
    return new Response(JSON.stringify({ ok: status < 400, message }), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
  // No-JavaScript fallback: send people back to the page they came from.
  const back = request.headers.get("Referer") || "/";
  return Response.redirect(back, 303);
}

async function handleForm(request, env) {
  let data;
  try {
    data = await request.formData();
  } catch {
    return reply(request, 400, "We couldn't read that form. Please try again.");
  }

  // Honeypot: real people never fill this in.
  if ((data.get("website") || "").toString().trim() !== "") {
    return reply(request, 200, "Thanks.");
  }

  const kind = (data.get("form") || "").toString();
  const spec = FORMS[kind];
  if (!spec) return reply(request, 400, "Unknown form.");

  const fields = {};
  for (const [key, value] of data.entries()) {
    if (key === "website" || typeof value !== "string") continue;
    fields[key] = value.trim().slice(0, MAX_FIELD);
  }

  const missing = spec.required.filter((key) => !fields[key]);
  if (missing.length) return reply(request, 400, "Please fill in the required fields.");
  if (!EMAIL.test(fields.email)) return reply(request, 400, "Please check your email address.");

  if (!env.FORM_WEBHOOK_URL) {
    return reply(request, 503, "This form isn't open yet. Please check back soon.");
  }

  const res = await fetch(env.FORM_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ form: kind, fields, receivedAt: new Date().toISOString() }),
  });
  if (!res.ok) return reply(request, 502, "Something went wrong on our side. Please try again.");

  return reply(request, 200, spec.ok);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // One canonical address: https and no www. Only Cloudflare's edge sends CF-Visitor,
    // so `wrangler dev` (which also sees the theopenbuild.com hostname) is left alone.
    const visitor = request.headers.get("CF-Visitor");
    const isProd = visitor !== null;
    const isHttp = isProd && visitor.includes('"http"');
    if (isProd && (isHttp || url.hostname === "www.theopenbuild.com")) {
      url.protocol = "https:";
      url.hostname = "theopenbuild.com";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/forms") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      }
      return handleForm(request, env);
    }

    const asset = await env.ASSETS.fetch(request);
    const res = new Response(asset.body, asset);

    // Tell browsers to always use https for this site, so a typed or bookmarked
    // http:// address never loads insecurely after the first visit.
    if (isProd) res.headers.set("Strict-Transport-Security", "max-age=31536000");

    // Hugo puts a content hash in the names of the built CSS and resized images,
    // so a changed file always gets a new URL and these can be cached for a year.
    // Font files carry a version in their names for the same reason.
    if (res.ok && FINGERPRINTED.test(url.pathname)) {
      res.headers.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    return res;
  },
};
