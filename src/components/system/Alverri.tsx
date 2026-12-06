import React, { useEffect, useRef, useState } from 'react';
import { X, Send } from 'lucide-react';
import {
  ACHIEVEMENTS,
  EXPERIENCE,
  PROFILE,
  PROJECTS,
  SKILLS,
  type PanelId,
} from '../../config/siteContent';

// Alverri is a tiny rule-based assistant that runs entirely in the browser.
// No network calls, no model: it matches keywords against src/config/siteContent.ts.

type Action = { type: 'panel'; id: PanelId } | { type: 'mode'; mode: 'system' | 'classic' } | null;
interface Reply {
  text: string;
  action: Action;
}
interface Msg {
  from: 'bot' | 'me';
  text: string;
}

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));

export function answer(raw: string): Reply {
  const q = raw.toLowerCase().trim();
  if (!q) return { text: 'Say something and I will try to help.', action: null };

  if (has(q, 'classic', 'normal', 'pages', 'traditional', 'ancient')) {
    return { text: 'Switching to the classic pages.', action: { type: 'mode', mode: 'classic' } };
  }
  if (has(q, 'system', 'board', 'chip', 'circuit')) {
    return { text: 'You are on the board already. Pick a pin.', action: { type: 'mode', mode: 'system' } };
  }
  if (has(q, 'game', 'play', 'arena', 'beat albert', 'leaderboard', 'challenge')) {
    return {
      text: 'Try the Arena: program a robot through GRC-style courses with blocks and beat my times. Tap "Beat Albert" at the top, or type arena in the terminal.',
      action: null,
    };
  }
  if (has(q, 'cv', 'resume', 'résumé')) {
    return { text: 'Opening the résumé. You can download it from the panel.', action: { type: 'panel', id: 'cv' } };
  }
  if (has(q, 'contact', 'email', 'reach', 'hire', 'intern', 'job', 'work with')) {
    return {
      text: `${PROFILE.seeking} Email: ${PROFILE.email}`,
      action: { type: 'panel', id: 'contact' },
    };
  }
  const proj = PROJECTS.find((p) => q.includes(p.name.toLowerCase()) || q.includes(p.id.replace(/-/g, ' ')));
  if (proj) {
    const status = { complete: 'complete', in_progress: 'in progress', paused: 'paused' }[proj.status];
    return { text: `${proj.name} (${status}): ${proj.blurb}`, action: { type: 'panel', id: 'projects' } };
  }
  if (has(q, 'project', 'built', 'build', 'made', 'portfolio', 'work')) {
    return {
      text: `Five projects on the board: ${PROJECTS.map((p) => p.name).join(', ')}.`,
      action: { type: 'panel', id: 'projects' },
    };
  }
  if (has(q, 'skill', 'stack', 'tech', 'language', 'tools')) {
    return {
      text: SKILLS.map((s) => `${s.group}: ${s.items.slice(0, 4).join(', ')}`).join('. ') + '.',
      action: { type: 'panel', id: 'about' },
    };
  }
  if (has(q, 'award', 'win', 'won', 'hackathon', 'cert', 'prize', 'yango', 'goldfields', 'hult', 'grc', 'robot')) {
    return {
      text: `Highlights: ${ACHIEVEMENTS.slice(0, 4).map((a) => a.title).join('; ')}.`,
      action: { type: 'panel', id: 'wins' },
    };
  }
  if (has(q, 'school', 'umat', 'study', 'education', 'degree', 'level', 'year')) {
    return { text: `${PROFILE.degree} at ${PROFILE.school}.`, action: { type: 'panel', id: 'about' } };
  }
  if (has(q, 'intern', 'experience', 'gridco', 'aaenics', 'iot head')) {
    return {
      text: EXPERIENCE.map((e) => `${e.title}, ${e.org}`).join('. ') + '.',
      action: { type: 'panel', id: 'about' },
    };
  }
  if (has(q, 'where', 'location', 'live', 'tema', 'tarkwa', 'ghana')) {
    return { text: `${PROFILE.location}.`, action: null };
  }
  if (has(q, 'journal', 'blog', 'post', 'write')) {
    return { text: 'Opening the journal.', action: { type: 'panel', id: 'journal' } };
  }
  if (has(q, 'who', 'about', 'albert', 'yourself')) {
    return { text: PROFILE.summary, action: { type: 'panel', id: 'about' } };
  }
  if (has(q, 'alverri', 'you', 'bot', 'assistant', 'companion')) {
    return {
      text: 'I am Alverri, a small companion that lives on this board. I run in your browser and answer from the site content, no cloud. The real Alverri device is a paused project.',
      action: null,
    };
  }
  if (has(q, 'hi', 'hello', 'hey', 'help')) {
    return {
      text: 'Hi! Ask about projects, skills, awards or the résumé, or tap a chip below.',
      action: null,
    };
  }
  return {
    text: 'I only know what is on this site. Try: projects, skills, awards, résumé, contact, or "classic".',
    action: null,
  };
}

const CHIPS = ['Show projects', 'Open résumé', 'Awards', 'Contact', 'Classic pages'];

// ---------------------------------------------------------------------------
// Sprite
// ---------------------------------------------------------------------------
const AlverriSprite: React.FC<{ awake: boolean; flip: boolean }> = ({ awake, flip }) => (
  <svg
    viewBox="0 0 64 64"
    className={`w-full h-full drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] ${awake ? '' : 'alverri-bob'}`}
    style={{ transform: flip ? 'scaleX(-1)' : undefined }}
    aria-hidden="true"
  >
    {/* antenna */}
    <line x1="32" y1="8" x2="32" y2="16" stroke="#c9a24b" strokeWidth="2" />
    <circle cx="32" cy="7" r="3" fill={awake ? '#7dffc4' : '#c9a24b'} className={awake ? '' : 'alverri-blink-led'} />
    {/* body */}
    <rect x="12" y="16" width="40" height="32" rx="10" fill="#14211f" stroke="#c9a24b" strokeWidth="2" />
    <rect x="17" y="21" width="30" height="20" rx="6" fill="#06100e" stroke="#3fb8a0" strokeWidth="1" />
    {/* eyes */}
    <g className="alverri-eyes">
      <circle cx="26" cy="31" r="3.2" fill="#7dffc4" />
      <circle cx="38" cy="31" r="3.2" fill="#7dffc4" />
    </g>
    {/* mouth trace */}
    <path d="M27 37 h10" stroke="#3fb8a0" strokeWidth="1.5" strokeLinecap="round" />
    {/* legs/pins */}
    {[18, 25, 32, 39, 46].map((x) => (
      <rect key={x} x={x - 1} y="48" width="2" height="6" fill="#c9a24b" />
    ))}
  </svg>
);

// ---------------------------------------------------------------------------
// Wanderer + chat
// ---------------------------------------------------------------------------
interface AlverriProps {
  /** Wander inside the positioned parent (desktop board). When false it just docks. */
  wander: boolean;
  onPanel: (id: PanelId) => void;
  onMode: (mode: 'system' | 'classic') => void;
  callSignal: number; // bump to call Alverri from outside (e.g. the "Call" button)
}

const SPOTS = [
  { x: 8, y: 14 }, { x: 30, y: 10 }, { x: 70, y: 12 }, { x: 92, y: 20 },
  { x: 90, y: 50 }, { x: 94, y: 82 }, { x: 62, y: 90 }, { x: 36, y: 88 },
  { x: 8, y: 80 }, { x: 5, y: 48 }, { x: 24, y: 34 }, { x: 76, y: 66 },
];

const Alverri: React.FC<AlverriProps> = ({ wander, onPanel, onMode, callSignal }) => {
  const [pos, setPos] = useState({ x: 8, y: 14 });
  const [flip, setFlip] = useState(false);
  const [called, setCalled] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Wander until called.
  useEffect(() => {
    if (!wander || called || reduced.current) return;
    const id = setInterval(() => {
      setPos((prev) => {
        const next = SPOTS[Math.floor(Math.random() * SPOTS.length)];
        setFlip(next.x < prev.x);
        return next;
      });
    }, 3600);
    return () => clearInterval(id);
  }, [wander, called]);

  const call = () => {
    setCalled(true);
    setPos({ x: 90, y: 84 });
    setFlip(true);
    setMsgs((m) =>
      m.length
        ? m
        : [
            {
              from: 'bot',
              text: `Beep! I'm Alverri. I can open ${PROFILE.short}'s projects, résumé and awards, or switch to the classic pages. What would you like?`,
            },
          ]
    );
  };

  useEffect(() => {
    if (callSignal > 0) call();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callSignal]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [msgs]);

  const send = (text: string) => {
    const t = text.trim().slice(0, 200);
    if (!t) return;
    const r = answer(t);
    setMsgs((m) => [...m, { from: 'me', text: t }, { from: 'bot', text: r.text }]);
    setInput('');
    if (r.action?.type === 'panel') onPanel(r.action.id);
    if (r.action?.type === 'mode') onMode(r.action.mode);
  };

  const dismiss = () => {
    setCalled(false);
    setPos(SPOTS[Math.floor(Math.random() * SPOTS.length)]);
  };

  const spriteStyle: React.CSSProperties = wander
    ? {
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transition: reduced.current ? 'none' : `left ${called ? 1.2 : 3}s cubic-bezier(.45,.05,.3,1), top ${called ? 1.2 : 3}s cubic-bezier(.45,.05,.3,1)`,
        transform: 'translate(-50%, -50%)',
      }
    : { right: 16, bottom: 16, position: 'fixed' };

  return (
    <>
      <button
        type="button"
        onClick={called ? dismiss : call}
        aria-label={called ? 'Send Alverri away' : 'Call Alverri, the site assistant'}
        title={called ? 'Send Alverri away' : 'Call Alverri'}
        className="absolute z-30 h-14 w-14 md:h-16 md:w-16 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] rounded-xl"
        style={spriteStyle}
      >
        <AlverriSprite awake={called} flip={flip} />
        {!called && (
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#0b1513]/90 border border-[#c9a24b]/40 px-1.5 py-0.5 text-[9px] font-mono tracking-widest text-[#e8dcc0]/80">
            CALL ME
          </span>
        )}
      </button>

      {called && (
        <div
          role="dialog"
          aria-label="Alverri assistant"
          className="fixed z-40 inset-x-3 bottom-24 md:inset-x-auto md:right-6 md:bottom-28 md:w-[22rem] rounded-xl border border-[#c9a24b]/50 bg-[#0b1513]/95 shadow-[0_20px_60px_rgba(0,0,0,0.7)] backdrop-blur font-mono"
        >
          <div className="flex items-center justify-between border-b border-[#c9a24b]/25 px-3 py-2">
            <span className="text-[11px] tracking-[0.25em] text-[#c9a24b]">ALVERRI // LOCAL</span>
            <button onClick={dismiss} aria-label="Close assistant" className="text-[#e8dcc0]/60 hover:text-[#e8dcc0]">
              <X size={14} />
            </button>
          </div>
          <div ref={logRef} className="max-h-40 md:max-h-56 overflow-y-auto px-3 py-2 space-y-2 text-[12px] leading-relaxed">
            {msgs.map((m, i) => (
              <p
                key={i}
                className={m.from === 'bot' ? 'text-[#e8dcc0]' : 'text-[#7dffc4] text-right'}
              >
                {m.from === 'me' ? '› ' : ''}
                {m.text}
              </p>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 px-3 pb-2">
            {CHIPS.map((c) => (
              <button
                key={c}
                onClick={() => send(c)}
                className="rounded-full border border-[#3fb8a0]/40 px-2 py-0.5 text-[10px] text-[#3fb8a0] hover:bg-[#3fb8a0]/10"
              >
                {c}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex border-t border-[#c9a24b]/25"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={200}
              placeholder="Ask Alverri…"
              aria-label="Message Alverri"
              className="flex-1 bg-transparent px-3 py-2 text-[12px] text-[#e8dcc0] placeholder:text-[#e8dcc0]/30 outline-none"
            />
            <button type="submit" aria-label="Send" className="px-3 text-[#c9a24b] hover:text-[#e8dcc0]">
              <Send size={14} />
            </button>
          </form>
          <p className="px-3 pb-2 text-[9px] text-[#e8dcc0]/35">
            Runs in your browser. No cloud, no tracking. Answers come from this site's content.
          </p>
        </div>
      )}
    </>
  );
};

export default Alverri;
