// Arena leaderboard. Players submit a PROGRAM (never a time). The server re-runs it through the
// same deterministic simulator, so scores cannot be faked. Storage: Upstash Redis (same store as
// the visit counter). Optional email alert via Resend when someone beats Albert's record.
//
// Env: UPSTASH_REDIS_REST_URL / _TOKEN (or KV_REST_API_URL / _TOKEN), ADMIN_TOKEN,
//      RESEND_API_KEY + ALERT_EMAIL (optional, for the "someone beat you" email).
import crypto from 'crypto';
import { getLevel } from '../shared/game/levels.js';
import { parseProgram } from '../shared/game/lang.js';
import { simulate, validateProgram, decodeScore, normalizeVehicle, minimalVehicle, totalOf } from '../shared/game/engine.js';
import { safeEqual } from './_auth.js';

const ADMIN_NICK = 'ALBERT';

// Three difficulties, each with its own leaderboard and record. Easy keeps the original keys, so existing
// records stay where they were.
const MODES = ['easy', 'hard', 'extreme'];
const modeOf = (m) => (MODES.includes(m) ? m : 'easy');
const sfx = (mode) => (mode === 'easy' ? '' : `:${mode}`);

// The server decides the vehicle, so a client cannot claim parts the difficulty does not allow.
//   easy:    parts the program needs are fitted automatically (turbo is the player's choice)
//   hard:    the player's own vehicle, no hand-wiring
//   extreme: the player's own vehicle, and every wire must be right
const vehicleFor = (mode, level, program, sub) => {
  if (mode === 'easy') return normalizeVehicle({ ...minimalVehicle(level, program), turbo: !!sub?.turbo });
  return normalizeVehicle({ ...(sub || {}), wired: mode === 'extreme', wiring: mode === 'extreme' ? sub?.wiring : {} });
};
const RL_MAX = 12; // submissions per minute per visitor

const cfg = () => {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || process.env.STORAGE_REST_API_URL || process.env.STORAGE_KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.STORAGE_REST_API_TOKEN || process.env.STORAGE_KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
};

const cmd = async (c, args) => {
  const r = await fetch(c.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${c.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).result;
};

const parSolution = (level) => {
  const r = simulate(level, level.par);
  return { nick: 'PAR', time: r.time, blocks: r.blocks, parts: r.parts, score: r.score, par: true };
};

const decode = (member, score) => ({
  nick: member,
  ...decodeScore(score),
  score,
});

async function board(c, level, mode) {
  const key = `game:lb:${level.id}${sfx(mode)}`;
  const raw = await cmd(c, ['ZRANGE', key, 0, 9, 'WITHSCORES']);
  const top = [];
  for (let i = 0; i < raw.length; i += 2) top.push(decode(raw[i], Number(raw[i + 1])));
  const albert = await cmd(c, ['ZSCORE', key, ADMIN_NICK]);
  const record = albert !== null ? { ...decode(ADMIN_NICK, Number(albert)), par: false } : parSolution(level);
  const total = await cmd(c, ['ZCARD', key]);
  return { top, record, total };
}

// Sends one email through Resend. Never throws; returns { ok, error } so the reason can be shown to the admin.
async function sendMail(subject, text) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL;
  if (!key) return { ok: false, error: 'RESEND_API_KEY is not set in Vercel.' };
  if (!to) return { ok: false, error: 'ALERT_EMAIL is not set in Vercel.' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Arena <onboarding@resend.dev>', to: [to], subject, text }),
    });
    if (r.ok) return { ok: true };
    const body = await r.text().catch(() => '');
    let msg = body;
    try { msg = JSON.parse(body).message || body; } catch { /* keep raw */ }
    return { ok: false, error: `Resend ${r.status}: ${String(msg).slice(0, 220)}` };
  } catch (e) {
    return { ok: false, error: 'Could not reach Resend.' };
  }
}

// Public address of the site, used for the link in the email. SITE_URL wins, then the request host.
const siteOrigin = (req) => {
  const set = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[\w.-]+(:\d+)?$/.test(set)) return set;
  const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').split(',')[0].trim();
  return /^[\w.-]+(:\d+)?$/.test(host) ? `https://${host}` : 'https://my-portfolio-ten-theta-68.vercel.app';
};

function sendAlert({ nick, level, result, record, origin, mode }) {
  const tag = mode === 'easy' ? '' : ` (${mode})`;
  return sendMail(
    `${nick} beat your record on "${level.name}"${tag}`,
    `${nick} just beat the record on ${level.name}${tag}.

` +
      `Their run: score ${(totalOf(result) / 10).toFixed(1)} (${(result.time / 10).toFixed(1)} s, ${result.blocks} blocks)
` +
      `Record:    score ${(totalOf(record) / 10).toFixed(1)} (${(record.time / 10).toFixed(1)} s, ${record.blocks} blocks, ${record.par ? 'par' : 'yours'})

` +
      `Take it back (log in with sudo first):
${origin}/arena?level=${encodeURIComponent(level.id)}${mode === 'easy' ? '' : `&mode=${mode}`}`,
  );
}

const maskEmail = (e) => (e ? e.replace(/^(.).*(@.*)$/, '$1***$2') : null);

const isAdminReq = (req) => {
  const expected = process.env.ADMIN_TOKEN;
  const supplied = String(req.headers['authorization'] || '').replace(/^Bearer /, '');
  return !!(expected && supplied && safeEqual(supplied, expected));
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();

  if (req.method === 'GET' && req.query?.alerts) {
    // Admin only: recent "someone beat your record" events and whether email is set up.
    if (!isAdminReq(req)) return res.status(401).json({ detail: 'Unauthorized' });
    let alerts = [];
    if (c) {
      try {
        alerts = (await cmd(c, ['LRANGE', 'game:alerts', 0, 29])).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
      } catch { /* storage hiccup: show an empty list */ }
    }
    return res.status(200).json({
      storage: !!c,
      email: { key: !!process.env.RESEND_API_KEY, to: !!process.env.ALERT_EMAIL, toMasked: maskEmail(process.env.ALERT_EMAIL) },
      alerts,
    });
  }

  if (req.method === 'GET') {
    const level = getLevel(String(req.query?.level || ''));
    if (!level) return res.status(400).json({ detail: 'Unknown level' });
    const par = parSolution(level);
    if (!c) return res.status(200).json({ configured: false, top: [], record: par, total: 0 });
    try {
      return res.status(200).json({ configured: true, mode: modeOf(req.query?.mode), ...(await board(c, level, modeOf(req.query?.mode))) });
    } catch {
      return res.status(200).json({ configured: false, top: [], record: par, total: 0 });
    }
  }

  if (req.method === 'DELETE') {
    // Moderation: admin only.
    const expected = process.env.ADMIN_TOKEN;
    const supplied = String(req.headers['authorization'] || '').replace(/^Bearer /, '');
    if (!expected || !supplied || !safeEqual(supplied, expected)) return res.status(401).json({ detail: 'Unauthorized' });
    if (!c) return res.status(503).json({ detail: 'Leaderboard storage not configured' });
    const { level: levelId, nickname, mode: dm } = req.body || {};
    const level = getLevel(String(levelId));
    if (!level || typeof nickname !== 'string') return res.status(400).json({ detail: 'Bad request' });
    await cmd(c, ['ZREM', `game:lb:${level.id}${sfx(modeOf(dm))}`, nickname]);
    await cmd(c, ['HDEL', `game:prog:${level.id}${sfx(modeOf(dm))}`, nickname]);
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') return res.status(405).json({ detail: 'Method not allowed' });

  if (req.body?.test === 'email') {
    if (!isAdminReq(req)) return res.status(401).json({ detail: 'Unauthorized' });
    const r = await sendMail('Arena test email', 'If you can read this, record alerts will reach you.');
    return res.status(200).json(r);
  }

  const { level: levelId, nickname, lang, code } = req.body || {};
  let { program } = req.body || {};
  const mode = modeOf(req.body?.mode);
  const level = getLevel(String(levelId));
  if (!level) return res.status(400).json({ detail: 'Unknown level' });
  if (lang) {
    // Python / C submissions are translated into blocks here, on the server, from the source text.
    const parsed = parseProgram(String(lang), code);
    if (parsed.error) return res.status(400).json({ detail: `Line ${parsed.error.line}: ${parsed.error.message}` });
    program = parsed.program;
  }
  if (!Array.isArray(program)) return res.status(400).json({ detail: 'Program must be a list of blocks.' });
  const vehicle = vehicleFor(mode, level, program, req.body?.vehicle);
  const bad = validateProgram(program, vehicle);
  if (bad) return res.status(400).json({ detail: bad });

  // Admin runs set Albert's record. A wrong token is rejected, not silently treated as a guest.
  let isAdmin = false;
  const auth = String(req.headers['authorization'] || '');
  if (auth) {
    const expected = process.env.ADMIN_TOKEN;
    if (!expected || !safeEqual(auth.replace(/^Bearer /, ''), expected)) {
      return res.status(401).json({ detail: 'Unauthorized' });
    }
    isAdmin = true;
  }

  let nick = ADMIN_NICK;
  if (!isAdmin) {
    nick = String(nickname || '').trim();
    if (!/^[A-Za-z0-9_\- ]{2,16}$/.test(nick)) {
      return res.status(400).json({ detail: 'Nickname must be 2-16 letters, numbers, spaces, - or _.' });
    }
    if (/^(albert|par|admin)$/i.test(nick)) return res.status(400).json({ detail: 'That nickname is reserved.' });
  }

  const result = simulate(level, program, vehicle);
  const summary = { solved: result.solved, reason: result.reason, time: result.time, blocks: result.blocks, parts: result.parts, score: result.score };
  if (!result.solved) return res.status(200).json({ ...summary, saved: false });
  if (!c) return res.status(200).json({ ...summary, saved: false, configured: false });

  try {
    if (!isAdmin) {
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
      const rl = `game:rl:${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16)}`;
      const n = await cmd(c, ['INCR', rl]);
      if (n === 1) await cmd(c, ['EXPIRE', rl, 60]);
      if (n > RL_MAX) return res.status(429).json({ detail: 'Slow down a little and try again in a minute.' });
    }

    const key = `game:lb:${level.id}${sfx(mode)}`;
    const before = await board(c, level, mode);
    const prev = await cmd(c, ['ZSCORE', key, nick]);
    const improved = prev === null || result.score < Number(prev);
    if (improved) {
      await cmd(c, ['ZADD', key, result.score, nick]);
      const json = JSON.stringify({ program, vehicle, lang: lang || 'blocks', code: lang ? code : undefined });
      if (json.length <= 20000) await cmd(c, ['HSET', `game:prog:${level.id}${sfx(mode)}`, nick, json]);
    }
    const rank = (await cmd(c, ['ZRANK', key, nick])) + 1;
    const beatRecord = !isAdmin && improved && result.score < before.record.score;
    let alerted = false;
    if (beatRecord) {
      // Log first so the on-site alert works even when email is not set up or fails.
      const mail = await sendAlert({ nick, level, result, record: before.record, origin: siteOrigin(req), mode });
      alerted = mail.ok;
      try {
        await cmd(c, ['LPUSH', 'game:alerts', JSON.stringify({
          t: Date.now(), nick, level: level.id, name: level.name, mode,
          score: totalOf(result), record: totalOf(before.record), par: !!before.record.par,
          emailed: mail.ok, error: mail.ok ? undefined : mail.error,
        })]);
        await cmd(c, ['LTRIM', 'game:alerts', 0, 49]);
      } catch { /* logging must never break a submission */ }
    }
    return res.status(200).json({
      ...summary,
      saved: true,
      improved,
      rank,
      beatRecord,
      alerted,
      isAdmin,
      mode,
    });
  } catch {
    return res.status(200).json({ ...summary, saved: false, detail: 'Leaderboard is unavailable right now.' });
  }
}
