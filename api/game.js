// Arena leaderboard. Players submit a PROGRAM (never a time). The server re-runs it through the
// same deterministic simulator, so scores cannot be faked. Storage: Upstash Redis (same store as
// the visit counter). Optional email alert via Resend when someone beats Albert's record.
//
// Env: UPSTASH_REDIS_REST_URL / _TOKEN (or KV_REST_API_URL / _TOKEN), ADMIN_TOKEN,
//      RESEND_API_KEY + ALERT_EMAIL (optional, for the "someone beat you" email).
import crypto from 'crypto';
import { getLevel } from '../shared/game/levels.js';
import { parseProgram } from '../shared/game/lang.js';
import { simulate, validateProgram, decodeScore, normalizeVehicle, totalOf } from '../shared/game/engine.js';
import { safeEqual } from './_auth.js';

const ADMIN_NICK = 'ALBERT';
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

async function board(c, level) {
  const key = `game:lb:${level.id}`;
  const raw = await cmd(c, ['ZRANGE', key, 0, 9, 'WITHSCORES']);
  const top = [];
  for (let i = 0; i < raw.length; i += 2) top.push(decode(raw[i], Number(raw[i + 1])));
  const albert = await cmd(c, ['ZSCORE', key, ADMIN_NICK]);
  const record = albert !== null ? { ...decode(ADMIN_NICK, Number(albert)), par: false } : parSolution(level);
  const total = await cmd(c, ['ZCARD', key]);
  return { top, record, total };
}

async function sendAlert({ nick, level, result, record }) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL;
  if (!key || !to) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Arena <onboarding@resend.dev>',
        to: [to],
        subject: `${nick} beat your record on "${level.name}"`,
        text:
          `${nick} just beat the record on ${level.name}.\n\n` +
          `Their run: score ${(totalOf(result) / 10).toFixed(1)} (${(result.time / 10).toFixed(1)} s, ${result.blocks} blocks)\n` +
          `Record:    score ${(totalOf(record) / 10).toFixed(1)} (${(record.time / 10).toFixed(1)} s, ${record.blocks} blocks, ${record.par ? 'par' : 'yours'})\n\n` +
          `Log in and take it back.`,
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const c = cfg();

  if (req.method === 'GET') {
    const level = getLevel(String(req.query?.level || ''));
    if (!level) return res.status(400).json({ detail: 'Unknown level' });
    const par = parSolution(level);
    if (!c) return res.status(200).json({ configured: false, top: [], record: par, total: 0 });
    try {
      return res.status(200).json({ configured: true, ...(await board(c, level)) });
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
    const { level: levelId, nickname } = req.body || {};
    const level = getLevel(String(levelId));
    if (!level || typeof nickname !== 'string') return res.status(400).json({ detail: 'Bad request' });
    await cmd(c, ['ZREM', `game:lb:${level.id}`, nickname]);
    await cmd(c, ['HDEL', `game:prog:${level.id}`, nickname]);
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') return res.status(405).json({ detail: 'Method not allowed' });

  const { level: levelId, nickname, lang, code } = req.body || {};
  let { program } = req.body || {};
  const vehicle = normalizeVehicle(req.body?.vehicle);
  const level = getLevel(String(levelId));
  if (!level) return res.status(400).json({ detail: 'Unknown level' });
  if (lang) {
    // Python / C submissions are translated into blocks here, on the server, from the source text.
    const parsed = parseProgram(String(lang), code);
    if (parsed.error) return res.status(400).json({ detail: `Line ${parsed.error.line}: ${parsed.error.message}` });
    program = parsed.program;
  }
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

    const key = `game:lb:${level.id}`;
    const before = await board(c, level);
    const prev = await cmd(c, ['ZSCORE', key, nick]);
    const improved = prev === null || result.score < Number(prev);
    if (improved) {
      await cmd(c, ['ZADD', key, result.score, nick]);
      const json = JSON.stringify({ program, vehicle, lang: lang || 'blocks', code: lang ? code : undefined });
      if (json.length <= 20000) await cmd(c, ['HSET', `game:prog:${level.id}`, nick, json]);
    }
    const rank = (await cmd(c, ['ZRANK', key, nick])) + 1;
    const beatRecord = !isAdmin && improved && result.score < before.record.score;
    let alerted = false;
    if (beatRecord) alerted = await sendAlert({ nick, level, result, record: before.record });
    return res.status(200).json({
      ...summary,
      saved: true,
      improved,
      rank,
      beatRecord,
      alerted,
      isAdmin,
    });
  } catch {
    return res.status(200).json({ ...summary, saved: false, detail: 'Leaderboard is unavailable right now.' });
  }
}
