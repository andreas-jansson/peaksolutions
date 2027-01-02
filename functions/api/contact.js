/* The contact form. Cloudflare Pages runs this at /api/contact; js/site.js sends the form here.
 *
 * It passes the message on by e-mail through Resend (resend.com). Set in Cloudflare, under Settings > Variables and Secrets:
 *   RESEND_API_KEY   (secret) the key of the Resend account. Without it the form says so, and offers the visitor's own mail program
 *   CONTACT_TO       where the messages go; the address below if it is not set
 *   CONTACT_FROM     who they come from. Resend's test sender, which is used if it is not set, only delivers to the
 *                    address the Resend account was opened with. For any other address, verify the domain at Resend first
 */
const TO = 'andreas.jansson@peaksolutions.com', FROM = 'Website <onboarding@resend.dev>', LIMIT = { name: 120, email: 200, message: 5000 };
const answer = (status, error) => new Response(JSON.stringify(error ? { ok: false, error } : { ok: true }), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const line = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

export async function onRequestPost({ request, env }) {
  // only from the site itself
  const origin = request.headers.get('Origin'); let same = false; try { same = new URL(origin).host === new URL(request.url).host; } catch { /* no origin, or not an address */ }
  if (!same) return answer(403, 'origin');
  if (+(request.headers.get('Content-Length') || 0) > 40000) return answer(413, 'size');
  let d; try { d = await request.json(); } catch { return answer(400, 'form'); }
  if (!d || typeof d !== 'object') return answer(400, 'form');
  if (line(d.website)) return answer(200);   // a field that people do not see: only a robot fills it in, and is told that all is well

  const name = line(d.name), email = line(d.email), message = String(d.message ?? '').trim();
  if (!name || !message || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) || name.length > LIMIT.name || email.length > LIMIT.email || message.length > LIMIT.message) return answer(400, 'form');
  if (!env.RESEND_API_KEY) return answer(503, 'setup');

  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'contact-form/1.0' },
      body: JSON.stringify({ from: env.CONTACT_FROM || FROM, to: [env.CONTACT_TO || TO], reply_to: email, subject: `Enquiry from ${name}`, text: `${message}\n\n${name}\n${email}` }) });
    if (r.ok) return answer(200);
    console.error('Resend answered', r.status, (await r.text()).slice(0, 300));   // to be read in the log of the deployment
  } catch (e) { console.error('Resend could not be reached', e?.name); }
  return answer(502, 'send');
}
