import crypto from 'crypto';

// Constant-time string comparison (hashes first so lengths always match).
export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Gate for every write endpoint. Fails closed: if ADMIN_TOKEN is not configured, nobody gets in.
export function requireAdmin(req, res) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) {
    res.status(500).json({ detail: 'Server configuration error: ADMIN_TOKEN is not set.' });
    return false;
  }
  const header = req.headers['authorization'] || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!supplied || !safeEqual(supplied, expected)) {
    res.status(401).json({ detail: 'Unauthorized' });
    return false;
  }
  return true;
}
