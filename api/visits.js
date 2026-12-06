// Anonymous visit counter. No names, no IPs, just one number.
//
// Storage is Upstash Redis over REST (free tier; add it from the Vercel Marketplace, which sets
// KV_REST_API_URL / KV_REST_API_TOKEN, or set UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
// If neither is configured the endpoint reports { configured: false } and the UI hides the count.
const KEY = 'portfolio:visits';

const cfg = () => {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || process.env.STORAGE_REST_API_URL || process.env.STORAGE_KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.STORAGE_REST_API_TOKEN || process.env.STORAGE_KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
};

const redis = async (c, path) => {
  const r = await fetch(`${c.url}/${path}`, { headers: { Authorization: `Bearer ${c.token}` } });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const j = await r.json();
  return Number(j.result);
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();
  if (!c) return res.status(200).json({ configured: false, count: null });

  try {
    if (req.method === 'POST') {
      const ua = String(req.headers['user-agent'] || '');
      if (/bot|crawl|spider|preview|monitor/i.test(ua)) {
        return res.status(200).json({ configured: true, count: (await redis(c, `get/${KEY}`)) || 0 });
      }
      return res.status(200).json({ configured: true, count: await redis(c, `incr/${KEY}`) });
    }
    if (req.method === 'GET') {
      return res.status(200).json({ configured: true, count: (await redis(c, `get/${KEY}`)) || 0 });
    }
    return res.status(405).json({ detail: 'Method not allowed' });
  } catch {
    return res.status(200).json({ configured: true, count: null });
  }
}
