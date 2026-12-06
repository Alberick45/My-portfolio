// Links and messages for sharing the portfolio and game challenges.

export const siteUrl = () => window.location.origin;

/** A link that opens the arena on a level. `beat` is a score in tenths of a second. */
export const challengeUrl = (levelId: string, opts: { beat?: number; from?: string } = {}) => {
  const u = new URL('/arena', siteUrl());
  u.searchParams.set('level', levelId);
  if (opts.beat && Number.isFinite(opts.beat)) u.searchParams.set('beat', String(Math.round(opts.beat)));
  const from = (opts.from || '').trim();
  if (/^[A-Za-z0-9_\- ]{2,16}$/.test(from)) u.searchParams.set('from', from);
  return u.toString();
};

export interface Challenge {
  level: string;
  beat: number | null; // tenths
  from: string | null;
}

/** Reads ?level=&beat=&from= once, on arrival. Everything is validated; nothing is trusted. */
export const readChallenge = (): Challenge | null => {
  const q = new URLSearchParams(window.location.search);
  const level = q.get('level');
  if (!level || !/^[a-z]\d{1,3}$/.test(level)) return null;
  const beatRaw = Number(q.get('beat'));
  const beat = Number.isFinite(beatRaw) && beatRaw > 0 && beatRaw < 100000 ? Math.round(beatRaw) : null;
  const from = q.get('from');
  return { level, beat, from: from && /^[A-Za-z0-9_\- ]{2,16}$/.test(from) ? from : null };
};

export const PORTFOLIO_TEXT = "Check out Albert's portfolio: a 3D robot-programming game you can play, plus his embedded, IoT and web projects.";
