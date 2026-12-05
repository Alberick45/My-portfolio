import { requireAdmin } from './_auth.js';

// The admin password is the ADMIN_TOKEN env var. The client sends it as a Bearer token;
// this endpoint only confirms it is valid so the UI can unlock admin controls.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed' });
  }
  if (!requireAdmin(req, res)) return;
  return res.status(200).json({ ok: true });
}
