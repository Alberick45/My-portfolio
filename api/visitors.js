// Visitor log. Entries go to Vercel's runtime logs (Dashboard -> Project -> Logs,
// search for "VISITOR"), NOT to git: committing per visit polluted the history
// and could trigger a redeploy for every single visitor.
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  const { name } = req.body || {};
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ detail: 'Missing or invalid visitor name' });
  }

  // Strip anything that could be used for markup injection and cap the length.
  const sanitizedName = name
    .replace(/[<>"'`]/g, '')
    .replace(/[\r\n\t]/g, ' ')
    .trim()
    .slice(0, 30);

  if (!sanitizedName) {
    return res.status(400).json({ detail: 'Invalid visitor name' });
  }

  console.log(
    'VISITOR',
    JSON.stringify({ name: sanitizedName, timestamp: new Date().toISOString() })
  );

  return res.status(200).json({ detail: 'Visitor logged' });
}
