// hardlystandard.com Worker: redirects, the inquiry endpoint, and static assets.

const MAX_BODY = 8192;
const NO_STORE = { "Cache-Control": "no-store" };
const SITE_ORIGIN = "https://hardlystandard.com";
const INBOX = "hello@hardlystandard.com";

const json = (body, status = 200) => Response.json(body, { status, headers: NO_STORE });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // URLs from the earlier version of the site. Query strings are preserved.
    const to = legacyRedirect(url.pathname);
    if (to) {
      url.pathname = to;
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/inquiry") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "POST", ...NO_STORE } });
      }
      const result = await handleInquiry(request, env);
      return isHtmlFormPost(request) ? htmlFormResponse(request, result) : result;
    }

    const res = await env.ASSETS.fetch(request);
    // The workers.dev address is a preview of the real site; keep it out of search results.
    if (url.hostname.endsWith(".workers.dev")) {
      const out = new Response(res.body, res);
      out.headers.set("X-Robots-Tag", "noindex");
      return out;
    }
    return res;
  },
};

const LEGACY = [
  [/^\/(?:solutions|work)(?:\/.*)?$/, "/build"],
  [/^\/products\/?$/, "/apps"],
  [/^\/products\/(endpaper|awayfold)\/?$/, "/apps/$1"],
  [/^\/products\/.+$/, "/apps"],
  [/^\/about\/?$/, "/approach"],
  [/^\/demos(?:\/.*)?$/, "/"],
];

export function legacyRedirect(pathname) {
  for (const [re, target] of LEGACY) {
    const m = pathname.match(re);
    if (m) return target.replace("$1", m[1] || "");
  }
  return null;
}

function isHtmlFormPost(request) {
  return (request.headers.get("content-type") || "").includes("application/x-www-form-urlencoded");
}

async function readBody(request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY) throw new Error("too_large");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("invalid_body");
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new Error("too_large");
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/json")) return JSON.parse(text);
  if (type.includes("application/x-www-form-urlencoded")) return Object.fromEntries(new URLSearchParams(text));
  throw new Error("invalid_body");
}

export async function handleInquiry(request, env, fetcher = fetch) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && origin !== SITE_ORIGIN) {
    return json({ message: "Please send your inquiry from this website." }, 403);
  }

  let body;
  try {
    const parsed = await readBody(request);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid_body");
    body = parsed;
  } catch (err) {
    return json(
      { message: "Please check your message and try again." },
      err instanceof Error && err.message === "too_large" ? 413 : 400,
    );
  }

  // Honeypot: pretend success.
  if (typeof body.website === "string" && body.website.trim()) return json({ ok: true });

  // Older clients sent "sell" instead of "organization".
  const legacySell = body.organization === undefined && typeof body.sell === "string";
  const orgRaw = body.organization ?? body.sell;
  const organization = typeof orgRaw === "string" ? orgRaw.trim() : "";
  const problem = typeof body.problem === "string" ? body.problem.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  const fields = {};
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    fields.email = "Enter a valid email address.";
  }
  if ((orgRaw !== undefined && typeof orgRaw !== "string") || organization.length > 200 || /[\r\n]/.test(organization) || organization.includes("\0")) {
    fields.organization = "Enter a company or organization name of up to 200 characters, or leave this blank.";
  }
  if (problem.length < 10 || problem.length > 4000 || problem.includes("\0")) {
    fields.problem = "Enter a message between 10 and 4,000 characters.";
  }
  if (Object.keys(fields).length) return json({ message: "A few details need another look.", fields }, 400);

  // Sales pitches and link spam get a visible refusal with the inbox address, so a real person
  // who trips the filter can still reach us. Log the reason only, never the message (see /privacy).
  const spam = spamReason(organization, problem);
  if (spam) {
    console.log(JSON.stringify({ event: "inquiry.filtered", reason: spam }));
    return json(
      { message: `This form is for project inquiries, and this message looks like a sales pitch or link spam. If we've got that wrong, email it to ${INBOX} instead.` },
      422,
    );
  }

  const inquiry = {
    id: typeof body.requestId === "string" && /^[0-9a-f-]{36}$/i.test(body.requestId) ? body.requestId : crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    organization,
    problem,
    email,
  };
  // Log only the ID. The inquiry itself goes to the inbox, not into Workers Logs (see /privacy).
  console.log(JSON.stringify({ event: "inquiry.received", id: inquiry.id }));

  // Preview deployments have no Resend key; they relay validated inquiries to the
  // production Worker through a service binding. Production never has INQUIRY_RELAY.
  if (!env.INQUIRY_EMAIL_API_KEY && env.INQUIRY_RELAY) {
    return relay(env.INQUIRY_RELAY, inquiry, legacySell);
  }

  if (!env.INQUIRY_EMAIL_API_KEY || !env.INQUIRY_EMAIL_FROM) {
    console.error(JSON.stringify({ event: "inquiry.delivery_unconfigured", id: inquiry.id }));
    return json({ message: `The form is temporarily unavailable. Please email ${INBOX} below.` }, 503);
  }

  try {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify({ sell: organization, problem, email })),
    );
    const hash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    const subject = legacySell || organization ? `Website inquiry: ${organization}` : "Website inquiry";
    const text = legacySell
      ? `What do you sell?\n${organization}\n\nWhat's hardly standard about it?\n${problem}\n\nReply to: ${email}\nInquiry ID: ${inquiry.id}`
      : `Reply to: ${email}\n\nCompany or organization: ${organization || "Not provided"}\n\nMessage\n${problem}\n\nInquiry ID: ${inquiry.id}`;

    const res = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${env.INQUIRY_EMAIL_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `inquiry/${inquiry.id}/${hash}`,
      },
      body: JSON.stringify({ from: env.INQUIRY_EMAIL_FROM, to: [INBOX], reply_to: email, subject, text }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      const detail = [err?.name, err?.message]
        .filter((v) => typeof v === "string")
        .join(": ")
        .replaceAll(env.INQUIRY_EMAIL_API_KEY, "[redacted]")
        .slice(0, 500);
      throw new Error(`email_status_${res.status}${detail ? `: ${detail}` : ""}`);
    }
    const receipt = await res.json();
    if (!receipt.id) throw new Error("email_receipt_missing");
    console.log(JSON.stringify({ event: "inquiry.emailed", id: inquiry.id, deliveryId: receipt.id }));
    return json({ ok: true });
  } catch (err) {
    console.error(JSON.stringify({ event: "inquiry.delivery_failed", id: inquiry.id, reason: err instanceof Error ? err.message : "unknown" }));
    return json({ message: "We couldn’t send this just now, but your text is still here, so try again or email us below." }, 502);
  }
}

// Phrases in a seller's voice, and the services unsolicited pitches usually sell. A message
// needs both kinds to be refused, so someone describing their own project isn't caught by
// mentioning one of these topics.
const PITCH = [
  /\bwe (?:can |could |will |also )?(?:help|offer|provide|speciali[sz]e|deliver)\b/,
  /\bour (?:services?|expertise|packages?|portfolio|price list|pricing|rates)\b/,
  /\bprice list\b/,
  /\b(?:may|can|could|shall) (?:i|we) (?:send|share)\b/,
  /\bsend (?:you )?(?:a |an |our |my |the )?(?:quote|proposal|portfolio|samples?|audit|report)\b/,
  /\bfree (?:audit|consultation|quote|trial|samples?|mock-?up|demo)\b/,
  /\b(?:are you|if you(?: are|'re|’re)?|if) (?:interested|looking)\b/,
  /\blooking to (?:improve|increase|boost|grow|redesign)\b/,
  /\b(?:boost|improve|increase|grow) your\b/,
  /\baffordable\b|\bcost[- ]effective\b/,
];
const PITCH_TOPICS = [
  /\bseo\b|search engine optimi[sz]ation/,
  /\b(?:google|meta|facebook|instagram|social media|ppc) ads?\b|\bppc\b/,
  /\b(?:digital|online|social media|email|content) marketing\b/,
  /\bonline (?:visibility|presence)\b/,
  /\bback-?links?\b|\blink[- ]building\b|\bguest posts?\b/,
  /\b(?:google )?rankings?\b|first page of google|\bgoogle maps\b/,
  /\blead generation\b|\b(?:more|qualified|quality) leads\b/,
  /\b(?:web|website|web site) (?:design|redesign|development)\b/,
  /\b(?:website|organic) traffic\b|\btraffic to your\b/,
  /\bai search optimi[sz]ation\b|\b(?:aeo|geo)\b/,
  /\b(?:logo|graphic) design\b|\bexplainer videos?\b|\bvideo (?:editing|animation)\b/,
  /\bvirtual assistants?\b|\bdata entry\b|\boutsourc(?:e|ing)\b|\bwhite[- ]label\b/,
  /\b(?:content|article|blog) writing\b|\bcopywriting\b/,
];
const count = (patterns, text) => patterns.reduce((n, re) => n + (re.test(text) ? 1 : 0), 0);

export function spamReason(organization, problem) {
  const text = `${organization}\n${problem}`.toLowerCase();
  if (/\[url=|<a\s+href/.test(text) || (text.match(/https?:\/\/|\bwww\./g) || []).length >= 3) return "links";
  const pitch = count(PITCH, text);
  const topics = count(PITCH_TOPICS, text);
  // A greeting addressed to the domain name is a mail-merge tell.
  const merged = /\b(?:hi|hello|hey|dear)\b[\s,]*(?:team[\s,]*)?(?:at )?hardlystandard(?:\.com)?\b/.test(text);
  if ((pitch >= 1 && topics >= 2) || (pitch >= 2 && topics >= 1) || (merged && pitch + topics >= 2)) return "pitch";
  return null;
}

async function relay(service, inquiry, legacySell) {
  const payload = legacySell
    ? { sell: inquiry.organization, problem: inquiry.problem, email: inquiry.email, requestId: inquiry.id }
    : { organization: inquiry.organization, problem: inquiry.problem, email: inquiry.email, requestId: inquiry.id };
  try {
    const res = await service.fetch(`${SITE_ORIGIN}/api/inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: SITE_ORIGIN },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    console.log(JSON.stringify({ event: "inquiry.relayed", id: inquiry.id, status: res.status }));
    return json(body, res.status);
  } catch (err) {
    console.error(JSON.stringify({ event: "inquiry.relay_failed", id: inquiry.id, reason: err instanceof Error ? err.message : "unknown" }));
    return json({ message: "We couldn’t send this just now, but your text is still here, so try again or email us below." }, 502);
  }
}

// For browsers without JavaScript: the form posts directly, so answer with a page.
async function htmlFormResponse(request, result) {
  if (result.ok) {
    return new Response(null, { status: 303, headers: { Location: new URL("/sent", request.url).toString(), ...NO_STORE } });
  }
  const body = await result.json().catch(() => ({}));
  const fields = Object.values(body.fields || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Message not sent · Hardly Standard</title><link rel="stylesheet" href="/site.css"></head><body><main class="wrap page-head prose"><h1>Your message wasn’t sent.</h1><p class="lede">${esc(body.message || "Please check your message and try again.")}</p>${fields.length ? `<ul>${fields.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}<p>Go back to fix it, or email <a href="mailto:${INBOX}">${INBOX}</a>.</p></main></body></html>`;
  return new Response(html, { status: result.status, headers: { "Content-Type": "text/html; charset=utf-8", ...NO_STORE } });
}
