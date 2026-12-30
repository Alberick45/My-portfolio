import React from 'react';

// Small animated block diagrams, one per project. Dots travel along the links to show how data moves.
// Nodes sit on a 320x150 canvas; links reference nodes by index.
interface N { x: number; y: number; t: string; s?: string }
interface Spec { color: string; nodes: N[]; links: [number, number][]; caption: string }

const SPECS: Record<string, Spec> = {
  'sanitary-hub-pro': {
    color: '#38bdf8',
    caption: 'Keypad + fingerprint in, product out, live stock to the dashboard',
    nodes: [
      { x: 8, y: 14, t: 'Keypad', s: 'choose item' },
      { x: 8, y: 106, t: 'Fingerprint', s: 'verify user' },
      { x: 122, y: 60, t: 'ESP32', s: 'controller' },
      { x: 236, y: 14, t: 'Dispenser', s: 'motor' },
      { x: 236, y: 106, t: 'Dashboard', s: 'stock + telemetry' },
    ],
    links: [[0, 2], [1, 2], [2, 3], [2, 4]],
  },
  thoughtholder: {
    color: '#a78bfa',
    caption: 'Capture, encrypt, store offline, sync device to device',
    nodes: [
      { x: 8, y: 60, t: 'Voice / text', s: 'Ctrl+Shift+B' },
      { x: 112, y: 14, t: 'Encrypt', s: 'AES-256-GCM' },
      { x: 112, y: 106, t: 'SQLite', s: 'offline store' },
      { x: 236, y: 14, t: 'Backup', s: '.thoughtbundle' },
      { x: 236, y: 106, t: 'Peer device', s: 'BLE / QR sync' },
    ],
    links: [[0, 1], [1, 2], [1, 3], [2, 4]],
  },
  focusflow: {
    color: '#34d399',
    caption: 'Pomodoro on the desk device, sessions saved to the cloud',
    nodes: [
      { x: 8, y: 14, t: 'Pomodoro', s: 'timer' },
      { x: 8, y: 106, t: 'Subject tag', s: 'what you study' },
      { x: 122, y: 60, t: 'ESP32', s: 'desk device' },
      { x: 236, y: 60, t: 'Supabase', s: 'session log' },
    ],
    links: [[0, 2], [1, 2], [2, 3]],
  },
  alverri: {
    color: '#fbbf24',
    caption: 'A local companion: hear, think on-device, answer',
    nodes: [
      { x: 8, y: 60, t: 'Microphone', s: 'hears you' },
      { x: 122, y: 14, t: 'Local brain', s: 'no cloud' },
      { x: 122, y: 106, t: 'Memory', s: 'on device' },
      { x: 236, y: 60, t: 'Speaker', s: 'answers' },
    ],
    links: [[0, 1], [1, 2], [1, 3]],
  },
  'mood-match': {
    color: '#fb7185',
    caption: 'Your words become a mood, the mood becomes sound',
    nodes: [
      { x: 8, y: 60, t: 'Your text', s: 'how you feel' },
      { x: 122, y: 14, t: 'Sentiment', s: 'NLP score' },
      { x: 122, y: 106, t: 'Mood map', s: 'tempo, key' },
      { x: 236, y: 60, t: 'Web Audio', s: 'plays music' },
    ],
    links: [[0, 1], [1, 2], [2, 3]],
  },
};

const FALLBACK: Spec = {
  color: '#38bdf8',
  caption: 'Idea to prototype to release',
  nodes: [
    { x: 8, y: 60, t: 'Idea', s: 'sketch' },
    { x: 122, y: 60, t: 'Build', s: 'code + parts' },
    { x: 236, y: 60, t: 'Ship', s: 'test + release' },
  ],
  links: [[0, 1], [1, 2]],
};

const W = 76;
const H = 30;

// Link goes from the right edge of the left node to the left edge of the right node (or vertically if stacked).
const pathFor = (a: N, b: N) => {
  const ax = a.x + W / 2, ay = a.y + H / 2, bx = b.x + W / 2, by = b.y + H / 2;
  if (Math.abs(ax - bx) < 4) return ay < by ? `M${ax},${a.y + H} V${b.y}` : `M${ax},${a.y} V${b.y + H}`;
  const left = ax < bx;
  const sx = left ? a.x + W : a.x;
  const ex = left ? b.x : b.x + W;
  const mid = (sx + ex) / 2;
  return `M${sx},${ay} H${mid} V${by} H${ex}`;
};

const ProjectDiagram: React.FC<{ id: string; compact?: boolean; showCaption?: boolean }> = ({ id, compact, showCaption = true }) => {
  const spec = SPECS[id] ?? FALLBACK;
  const uid = `pd-${id}`;
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <figure className="theme-dark m-0">
      <svg
        viewBox="0 0 320 150"
        className={`w-full rounded-lg border border-white/5 bg-slate-950 ${compact ? 'max-h-[130px]' : ''}`}
        role="img"
        aria-label={spec.caption}
      >
        <defs>
          <pattern id={`${uid}-g`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M16 0H0V16" fill="none" stroke="#fff" strokeOpacity=".04" />
          </pattern>
        </defs>
        <rect width="320" height="150" fill={`url(#${uid}-g)`} />
        {spec.links.map(([a, b], i) => {
          const d = pathFor(spec.nodes[a], spec.nodes[b]);
          return (
            <g key={i}>
              <path id={`${uid}-l${i}`} d={d} fill="none" stroke={spec.color} strokeOpacity=".4" strokeWidth="1.5" strokeDasharray="3 3" />
              {!reduced && (
                <circle r="3.2" fill={spec.color}>
                  <animateMotion dur={`${2.2 + i * 0.4}s`} repeatCount="indefinite" begin={`${i * 0.5}s`}>
                    <mpath href={`#${uid}-l${i}`} />
                  </animateMotion>
                </circle>
              )}
            </g>
          );
        })}
        {spec.nodes.map((n, i) => (
          <g key={n.t} className="pd-node" style={{ animationDelay: `${i * 0.1}s` }}>
            <rect x={n.x} y={n.y} width={W} height={H} rx="6" fill="#0b1220" stroke={spec.color} strokeOpacity=".7" />
            <text x={n.x + W / 2} y={n.y + 13} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#f1f5f9" fontFamily="system-ui, sans-serif">{n.t}</text>
            {n.s && <text x={n.x + W / 2} y={n.y + 24} textAnchor="middle" fontSize="7" fill="#94a3b8" fontFamily="system-ui, sans-serif">{n.s}</text>}
          </g>
        ))}
      </svg>
      {showCaption && <figcaption className="mt-2 text-xs text-slate-500">{spec.caption}</figcaption>}
    </figure>
  );
};

export default ProjectDiagram;
