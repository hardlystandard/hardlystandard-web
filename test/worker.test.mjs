import worker, { handleInquiry } from '../worker/index.js';
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('ok', m); };
const env = { ASSETS: { fetch: async (r) => new Response('asset:' + new URL(r.url).pathname) } };
const R = (path, init) => new Request('https://preview.example' + path, init);
let r;
for (const [from, to] of [
  ['/solutions/order-logic/?a=1&b=2', '/build?a=1&b=2'], ['/solutions', '/build'], ['/work/x?y=1', '/build?y=1'],
  ['/products', '/apps'], ['/products/endpaper', '/apps/endpaper'], ['/products/awayfold/', '/apps/awayfold'], ['/products/ratherable', '/apps'],
  ['/about', '/approach'], ['/demos/last-we-spoke/', '/'], ['/demos/daystead', '/'],
]) {
  r = await worker.fetch(R(from), env);
  assert(r.status === 301 && r.headers.get('location') === 'https://preview.example' + to, 'legacy ' + from + ' -> ' + r.headers.get('location'));
}
r = await worker.fetch(R('/approach'), env); assert((await r.text()) === 'asset:/approach' && !r.headers.get('x-robots-tag'), 'assets passthrough');
r = await worker.fetch(new Request('https://hardlystandard-web.x.workers.dev/approach'), env); assert(r.headers.get('x-robots-tag') === 'noindex', 'workers.dev noindex');
r = await worker.fetch(R('/api/inquiry'), env); assert(r.status === 405, 'GET 405');
const post = (body, headers = {}) => R('/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
r = await worker.fetch(post({ email: 'bad', problem: 'short' }), env);
let j = await r.json(); assert(r.status === 400 && j.fields.email && j.fields.problem, 'validation 400');
r = await worker.fetch(post({ email: 'a@b.co', problem: 'long enough message' }, { origin: 'https://evil.example' }), env);
assert(r.status === 403, 'origin 403');
r = await worker.fetch(post({ email: 'a@b.co', problem: 'long enough message', website: 'spam' }), env);
assert(r.status === 200, 'honeypot ok');
r = await worker.fetch(post({ email: 'a@b.co', problem: 'long enough message' }), env);
assert(r.status === 503, 'unconfigured 503');
// Resend path
let sent;
const fake = async (url, init) => { sent = { url, init }; return Response.json({ id: 'em_1' }); };
r = await handleInquiry(post({ email: 'a@b.co', organization: 'Acme', problem: 'long enough message', requestId: '123e4567-e89b-12d3-a456-426614174000' }),
  { INQUIRY_EMAIL_API_KEY: 'k', INQUIRY_EMAIL_FROM: 'Hardly Standard <hello@hardlystandard.com>' }, fake);
const b = JSON.parse(sent.init.body);
assert(r.status === 200 && sent.url === 'https://api.resend.com/emails' && b.to[0] === 'hello@hardlystandard.com' && b.reply_to === 'a@b.co' && b.subject === 'Website inquiry: Acme' && sent.init.headers['Idempotency-Key'].startsWith('inquiry/123e4567-e89b-12d3-a456-426614174000/'), 'resend payload');
// Relay path
let relayed;
const relayEnv = { INQUIRY_RELAY: { fetch: async (url, init) => { relayed = { url, init }; return Response.json({ ok: true }); } } };
r = await handleInquiry(post({ email: 'a@b.co', problem: 'long enough message' }), relayEnv);
assert(r.status === 200 && relayed.url === 'https://hardlystandard.com/api/inquiry' && relayed.init.headers.Origin === 'https://hardlystandard.com', 'relay');
// No-JS form post
const form = (s) => R('/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: s });
r = await worker.fetch(form('email=a%40b.co&organization=&problem=long+enough+message&website='), { ...env, ...relayEnv });
assert(r.status === 303 && r.headers.get('location').endsWith('/sent'), 'no-js success 303');
r = await worker.fetch(form('email=bad&problem=x'), env);
assert(r.status === 400 && (r.headers.get('content-type') || '').includes('text/html'), 'no-js error html');
r = await worker.fetch(post('x'.repeat(9000), { 'content-length': '9000' }), env); assert(r.status === 413, 'too large');

// Logs carry the inquiry ID only, never the visitor's email, company, or message.
{
  const lines = [], orig = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try {
    await handleInquiry(post({ email: 'private@example.com', organization: 'Secret Co', problem: 'confidential message text', requestId: '123e4567-e89b-12d3-a456-426614174999' }),
      { INQUIRY_EMAIL_API_KEY: 'k', INQUIRY_EMAIL_FROM: 'x <hello@hardlystandard.com>' }, async () => Response.json({ id: 'em_2' }));
  } finally { console.log = orig; }
  const all = lines.join('\n');
  assert(all.includes('123e4567-e89b-12d3-a456-426614174999') && !/private@example\.com|Secret Co|confidential message/.test(all), 'logs carry only the inquiry id');
}
