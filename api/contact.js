// Sends the "Bring me your problem" form by email through Resend (free plan).
// Needs RESEND_API_KEY and ALERT_EMAIL in Vercel. Without them the page falls back to the visitor's email app.
const recent = new Map(); // best-effort limit per warm instance
const clean = (v, max) => String(v ?? '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const b = req.body || {};
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: only bots fill it

  const name = clean(b.name, 100).replace(/[\r\n]+/g, ' ');
  const email = clean(b.email, 150);
  const message = clean(b.message, 4000);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL;
  if (!key || !to) return res.status(503).json({ ok: false });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 3600000);
  if (times.length >= 5) return res.status(429).json({ ok: false });
  recent.set(ip, [...times, now]);

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Portfolio <onboarding@resend.dev>',
        to: [to],
        reply_to: email,
        subject: `A problem from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
    });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
  } catch {
    return res.status(502).json({ ok: false });
  }
}
