import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Terminal, Bot, Gamepad2, X, Download, ExternalLink, Mail, Github, Linkedin, Copy, Check } from 'lucide-react';
import Alverri from './Alverri';
import ProjectDiagram from '../motion/ProjectDiagram';
import BootSequence, { bootAlreadySeen } from './BootSequence';
import SerialMonitor from './SerialMonitor';
import ShareButton from '../ShareButton';
import { siteUrl, PORTFOLIO_TEXT } from '../../lib/share';
import { useVisitCount } from '../../lib/visits';
import ModeSwitch, { type Mode } from '../ModeSwitch';
import {
  ACHIEVEMENTS,
  EXPERIENCE,
  PANELS,
  PROFILE,
  PROJECTS,
  SKILLS,
  type PanelId,
} from '../../config/siteContent';

interface Props {
  onMode: (m: Mode, sectionId?: string) => void;
  onOpenTerminal: () => void;
}

const GOLD = '#c9a24b';
const VERDIGRIS = '#3fb8a0';
const PARCHMENT = '#e8dcc0';

// Module geometry in the 1200x700 SVG space. Left column then right column.
const MODULE_W = 220;
const MODULE_H = 92;
const SLOTS = [
  { x: 60, y: 70 }, { x: 60, y: 304 }, { x: 60, y: 538 },
  { x: 920, y: 70 }, { x: 920, y: 304 }, { x: 920, y: 538 },
];
// Panel order maps onto slots: about, projects, journal | wins, contact, cv
const traceFor = (slot: number): string => {
  const left = slot < 3;
  const row = slot % 3;
  const cy = SLOTS[slot].y + MODULE_H / 2;
  const startX = left ? SLOTS[slot].x + MODULE_W : SLOTS[slot].x;
  const dir = left ? 1 : -1;
  const chipX = left ? 470 : 730;
  const pinY = [285, 350, 415][row];
  if (row === 1) return `M${startX},${cy} H${chipX}`;
  const bendX = startX + dir * 70;
  const diagY = row === 0 ? cy + 70 : cy - 70;
  const elbowX = bendX + dir * 70;
  return `M${startX},${cy} H${bendX} L${elbowX},${diagY} V${pinY} H${chipX}`;
};

function useIsDesktop() {
  const [d, setD] = useState(() => (typeof window === 'undefined' ? true : window.innerWidth >= 900));
  useEffect(() => {
    const on = () => setD(window.innerWidth >= 900);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return d;
}

// ---------------------------------------------------------------------------
// Panel contents
// ---------------------------------------------------------------------------
const H = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-2 mt-5 first:mt-0 text-[11px] font-mono tracking-[0.25em] text-[#c9a24b]">{children}</h3>
);

const statusStyle: Record<string, string> = {
  complete: 'border-emerald-400/50 text-emerald-300',
  in_progress: 'border-amber-300/60 text-amber-200',
  paused: 'border-slate-400/50 text-slate-300',
};
const statusLabel: Record<string, string> = { complete: 'COMPLETE', in_progress: 'IN PROGRESS', paused: 'PAUSED' };

const AboutPanel = () => (
  <div className="space-y-1 text-sm leading-relaxed text-[#e8dcc0]/90">
    <p>{PROFILE.summary}</p>
    <p className="text-[#7dffc4]">{PROFILE.seeking}</p>
    <H>EDUCATION</H>
    <p>{PROFILE.degree}</p>
    <p className="text-[#e8dcc0]/60">{PROFILE.school}</p>
    <H>EXPERIENCE</H>
    {EXPERIENCE.map((e) => (
      <div key={e.title} className="mb-2">
        <p className="font-semibold">
          {e.title} <span className="font-normal text-[#e8dcc0]/60">· {e.org}</span>
          {e.dates && <span className="font-mono text-[11px] text-[#e8dcc0]/50"> · {e.dates}</span>}
        </p>
        <ul className="ml-4 list-disc text-[#e8dcc0]/75">
          {e.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    ))}
    <H>SKILLS</H>
    {SKILLS.map((s) => (
      <p key={s.group}>
        <span className="font-mono text-[11px] text-[#3fb8a0]">{s.group}: </span>
        {s.items.join(' · ')}
      </p>
    ))}
  </div>
);

const ProjectsPanel = () => (
  <div className="grid gap-3 sm:grid-cols-2">
    {PROJECTS.map((p) => (
      <article key={p.id} className="rounded-lg border border-[#c9a24b]/25 bg-[#0b1513] p-3">
        <div className="mb-2"><ProjectDiagram id={p.id} compact showCaption={false} /></div>
        <div className="mb-1 flex items-start justify-between gap-2">
          <h4 className="font-semibold text-[#e8dcc0]">{p.name}</h4>
          <span className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] tracking-widest ${statusStyle[p.status]}`}>
            {statusLabel[p.status]}
          </span>
        </div>
        <p className="mb-1 font-mono text-[10px] tracking-wider text-[#3fb8a0]">{p.kind}</p>
        <p className="text-[13px] leading-relaxed text-[#e8dcc0]/75">{p.blurb}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {p.tags.map((t) => (
            <span key={t} className="rounded bg-[#c9a24b]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#c9a24b]">
              {t}
            </span>
          ))}
          {p.link && (
            <a
              href={p.link}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[#7dffc4] hover:underline"
            >
              GitHub <ExternalLink size={10} />
            </a>
          )}
        </div>
      </article>
    ))}
  </div>
);

interface Post {
  id: string;
  title: string;
  excerpt?: string;
}
const JournalPanel: React.FC<{ onOpenClassic: () => void }> = ({ onOpenClassic }) => {
  const [posts, setPosts] = useState<Post[] | null>(null);
  useEffect(() => {
    fetch('/posts.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setPosts(Array.isArray(d) ? d.slice(0, 5) : []))
      .catch(() => setPosts([]));
  }, []);
  return (
    <div className="space-y-3 text-sm">
      {posts === null && <p className="font-mono text-[#e8dcc0]/50">Reading flash…</p>}
      {posts?.length === 0 && <p className="text-[#e8dcc0]/60">No entries yet.</p>}
      {posts?.map((p) => (
        <article key={p.id} className="rounded-lg border border-[#c9a24b]/25 bg-[#0b1513] p-3">
          <h4 className="font-semibold text-[#e8dcc0]">{p.title}</h4>
          {p.excerpt && <p className="mt-1 text-[13px] text-[#e8dcc0]/70">{p.excerpt}</p>}
        </article>
      ))}
      <button
        onClick={onOpenClassic}
        className="rounded-full border border-[#c9a24b]/60 px-4 py-1.5 font-mono text-[11px] tracking-widest text-[#c9a24b] hover:bg-[#c9a24b]/10"
      >
        READ THE FULL JOURNAL IN CLASSIC →
      </button>
    </div>
  );
};

const WinsPanel = () => (
  <ul className="space-y-2">
    {ACHIEVEMENTS.map((a) => (
      <li key={a.title} className="flex gap-3 rounded-lg border border-[#c9a24b]/20 bg-[#0b1513] p-3">
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#c9a24b]" />
        <div>
          <p className="text-sm font-semibold text-[#e8dcc0]">{a.title}</p>
          {a.detail && <p className="text-[12px] text-[#e8dcc0]/60">{a.detail}</p>}
        </div>
      </li>
    ))}
  </ul>
);

const ContactPanel = () => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };
  const row = 'flex items-center gap-3 rounded-lg border border-[#c9a24b]/25 bg-[#0b1513] p-3 text-sm hover:border-[#c9a24b]/60';
  return (
    <div className="space-y-3">
      <p className="text-sm text-[#7dffc4]">{PROFILE.seeking}</p>
      <div className={row}>
        <Mail size={16} className="text-[#c9a24b]" />
        <a href={`mailto:${PROFILE.email}`} className="flex-1 break-all text-[#e8dcc0] hover:underline">
          {PROFILE.email}
        </a>
        <button onClick={copy} aria-label="Copy email" className="text-[#e8dcc0]/60 hover:text-[#e8dcc0]">
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>
      <a className={row} href={PROFILE.github} target="_blank" rel="noopener noreferrer">
        <Github size={16} className="text-[#c9a24b]" /> github.com/Alberick45
      </a>
      <a className={row} href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer">
        <Linkedin size={16} className="text-[#c9a24b]" /> LinkedIn
      </a>
      <p className="text-[12px] text-[#e8dcc0]/50">{PROFILE.location}</p>
    </div>
  );
};

const CvPanel = () => (
  <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <a
        href={PROFILE.cv}
        download="Albert-Baiden-Amissah-Resume.pdf"
        className="inline-flex items-center gap-2 rounded-full bg-[#c9a24b] px-4 py-1.5 font-mono text-[11px] font-bold tracking-widest text-[#0b1513]"
      >
        <Download size={13} /> DOWNLOAD PDF
      </a>
      <a
        href={PROFILE.cv}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full border border-[#c9a24b]/60 px-4 py-1.5 font-mono text-[11px] tracking-widest text-[#c9a24b]"
      >
        <ExternalLink size={13} /> OPEN IN NEW TAB
      </a>
    </div>
    <iframe
      title="Résumé"
      src={`${PROFILE.cv}#toolbar=0&navpanes=0`}
      className="hidden h-[60vh] w-full rounded-lg border border-[#c9a24b]/30 bg-white md:block"
    />
    <p className="text-[12px] text-[#e8dcc0]/50 md:hidden">Tap download or open to view the résumé.</p>
  </div>
);

// ---------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------
const SystemBoard: React.FC<Props> = ({ onMode, onOpenTerminal }) => {
  const desktop = useIsDesktop();
  const [booted, setBooted] = useState(bootAlreadySeen);
  const tilt = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const visits = useVisitCount();
  const [active, setActive] = useState<PanelId | null>(null);
  const [hover, setHover] = useState<PanelId | null>(null);
  const [callSignal, setCallSignal] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  useEffect(() => {
    if (!active) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setActive(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  // The probe glow follows the cursor; the board leans a few degrees towards it.
  const onProbe = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const r = root.current?.getBoundingClientRect();
    if (!r) return;
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    root.current?.style.setProperty('--px', `${e.clientX - r.left}px`);
    root.current?.style.setProperty('--py', `${e.clientY - r.top}px`);
    if (tilt.current) tilt.current.style.transform = `perspective(1400px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
  };

  const activeMeta = PANELS.find((p) => p.id === active);
  const switchClassic = (id?: string) => {
    setActive(null);
    onMode('classic', id);
  };

  const body = (id: PanelId) => {
    switch (id) {
      case 'about': return <AboutPanel />;
      case 'projects': return <ProjectsPanel />;
      case 'journal': return <JournalPanel onOpenClassic={() => switchClassic('journal')} />;
      case 'wins': return <WinsPanel />;
      case 'contact': return <ContactPanel />;
      case 'cv': return <CvPanel />;
    }
  };

  return (
    <div
      ref={root}
      onPointerMove={onProbe}
      className={`relative min-h-[100dvh] overflow-hidden bg-[#050c0b] pb-8 text-[#e8dcc0] ${booted ? 'sys-ready' : ''}`}
    >
      {!booted && <BootSequence onDone={() => setBooted(true)} />}
      <div className="sys-probe pointer-events-none absolute inset-0" />
      <SerialMonitor visits={visits} />
      {/* PCB base: fine grid + soft vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(63,184,160,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(63,184,160,0.05) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(20,60,50,0.35),transparent_60%),radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.75))]" />

      {/* Top bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
        <div>
          <p className="font-serif text-lg tracking-[0.2em] text-[#c9a24b]">ALBERT·32</p>
          <p className="font-mono text-[10px] tracking-[0.3em] text-[#e8dcc0]/50">REV. MMXXVI · {PROFILE.role.toUpperCase()}{visits !== null && <> · {visits.toLocaleString()} VISITS</>}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCallSignal((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3fb8a0]/50 px-3 py-1 font-mono text-[11px] tracking-widest text-[#3fb8a0] hover:bg-[#3fb8a0]/10"
          >
            <Bot size={13} /> <span className="whitespace-nowrap">ALVERRI</span>
          </button>
          <a
            href="/arena"
            onClick={(e) => {
              e.preventDefault();
              window.history.pushState({}, '', '/arena');
              window.dispatchEvent(new Event('pushstate-changed'));
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/10 px-3 py-1 font-mono text-[11px] tracking-widest text-amber-200 hover:bg-amber-400/20"
          >
            <Gamepad2 size={13} /> <span className="whitespace-nowrap">BEAT ALBERT</span>
          </a>
          <ShareButton variant="icon" align="right" label="Share this portfolio" url={siteUrl()} text={PORTFOLIO_TEXT} />
          <button
            onClick={onOpenTerminal}
            aria-label="Open terminal"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#c9a24b]/40 px-3 py-1 font-mono text-[11px] tracking-widest text-[#c9a24b]/80 hover:bg-[#c9a24b]/10"
          >
            <Terminal size={13} /> <span className="hidden sm:inline">TERMINAL</span>
          </button>
          <ModeSwitch mode="system" onChange={(m) => onMode(m)} />
        </div>
      </header>

      {desktop ? (
        <main className="relative mx-auto w-full max-w-[1280px] px-4 pb-10">
          <div ref={tilt} className="sys-tilt relative" style={{ aspectRatio: '1200 / 700' }}>
            <svg
              viewBox="0 0 1200 700"
              className="absolute inset-0 h-full w-full"
              role="group"
              aria-label="Portfolio as a microcontroller board. Select a module to open a section."
            >
              <defs>
                <pattern id="meander" width="24" height="16" patternUnits="userSpaceOnUse">
                  <path d="M0 14 V2 H18 V10 H8 V6 H14" fill="none" stroke={GOLD} strokeWidth="1.4" opacity="0.55" />
                </pattern>
                <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Greek key borders */}
              <rect x="0" y="0" width="1200" height="16" fill="url(#meander)" />
              <rect x="0" y="684" width="1200" height="16" fill="url(#meander)" />

              {/* Astrolabe ring around the chip */}
              <g
                className={reduced ? '' : 'ring-spin'}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                opacity="0.55"
              >
                <circle cx="600" cy="350" r="190" fill="none" stroke={GOLD} strokeWidth="1" strokeDasharray="2 6" />
                <circle cx="600" cy="350" r="172" fill="none" stroke={GOLD} strokeWidth="0.6" />
                {Array.from({ length: 48 }).map((_, i) => {
                  const a = (i / 48) * Math.PI * 2;
                  const r1 = 172;
                  const r2 = i % 4 === 0 ? 160 : 166;
                  return (
                    <line
                      key={i}
                      x1={600 + Math.cos(a) * r1}
                      y1={350 + Math.sin(a) * r1}
                      x2={600 + Math.cos(a) * r2}
                      y2={350 + Math.sin(a) * r2}
                      stroke={GOLD}
                      strokeWidth="0.8"
                    />
                  );
                })}
              </g>

              {/* Decorative secondary traces */}
              <g stroke={VERDIGRIS} strokeWidth="1.2" fill="none" opacity="0.22">
                <path d="M280,150 H330 M280,200 H400 L440,240" />
                <path d="M920,150 H870 M920,200 H800 L760,240" />
                <path d="M280,400 H340 L380,440 V520 H280" />
                <path d="M920,400 H860 L820,440 V520 H920" />
                <path d="M470,470 V560 H540 M730,470 V560 H660" />
                <path d="M520,240 V120 H680 V240" />
              </g>
              {[[330,150],[400,200],[340,400],[860,400],[870,150],[540,560],[660,560]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="4" fill="none" stroke={GOLD} strokeWidth="1.2" opacity="0.6" />
              ))}

              {/* Main traces + travelling signals */}
              {PANELS.map((p, i) => {
                const on = hover === p.id || active === p.id;
                return (
                  <g key={p.id}>
                    <path
                      id={`trace-${p.id}`}
                      d={traceFor(i)}
                      fill="none"
                      stroke={on ? '#f0cd7a' : GOLD}
                      strokeWidth={on ? 3.2 : 2.2}
                      strokeLinejoin="round"
                      opacity={on ? 1 : 0.75}
                      pathLength={1}
                      className={reduced ? '' : 'trace-draw'}
                      style={{ animationDelay: `${i * 0.15}s`, filter: on ? 'url(#glow)' : undefined }}
                    />
                    {!reduced && (
                      <circle r="3.2" fill="#7dffc4" filter="url(#glow)">
                        <animateMotion dur={`${3.2 + i * 0.5}s`} repeatCount="indefinite" begin={`${i * 0.4}s`}>
                          <mpath href={`#trace-${p.id}`} />
                        </animateMotion>
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Silkscreen components */}
              <g fill="none" stroke={PARCHMENT} strokeWidth="1" opacity="0.5">
                <rect x="570" y="590" width="60" height="26" rx="13" />
                <text x="600" y="607" textAnchor="middle" fontSize="9" fill={PARCHMENT} stroke="none" fontFamily="monospace">32.768k</text>
                <rect x="552" y="16" width="96" height="30" rx="4" />
                <text x="600" y="35" textAnchor="middle" fontSize="9" fill={PARCHMENT} stroke="none" fontFamily="monospace">USB-C · 5V</text>
                <rect x="360" y="610" width="34" height="12" />
                <rect x="806" y="610" width="34" height="12" />
                <text x="377" y="640" textAnchor="middle" fontSize="8" fill={PARCHMENT} stroke="none" fontFamily="monospace">R1 10k</text>
                <text x="823" y="640" textAnchor="middle" fontSize="8" fill={PARCHMENT} stroke="none" fontFamily="monospace">C3 100n</text>
              </g>

              {/* The chip */}
              <g>
                {/* pins */}
                {Array.from({ length: 8 }).map((_, i) => {
                  const o = 262 + i * 24;
                  return (
                    <g key={i} fill={GOLD}>
                      <rect x="472" y={o} width="18" height="8" />
                      <rect x="710" y={o} width="18" height="8" />
                      <rect x={512 + i * 24} y="232" width="8" height="18" />
                      <rect x={512 + i * 24} y="450" width="8" height="18" />
                    </g>
                  );
                })}
                <rect x="490" y="250" width="220" height="200" rx="8" fill="#0a1412" stroke={GOLD} strokeWidth="2" />
                <rect x="500" y="260" width="200" height="180" rx="4" fill="none" stroke={VERDIGRIS} strokeWidth="0.8" opacity="0.5" />
                <circle cx="512" cy="272" r="4" fill={GOLD} /> {/* pin-1 marker */}
                <text x="600" y="322" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="30" letterSpacing="6" fill={GOLD}>
                  ALBERT
                </text>
                <text x="600" y="352" textAnchor="middle" fontFamily="monospace" fontSize="12" letterSpacing="4" fill={PARCHMENT} opacity="0.8">
                  BAIDEN-AMISSAH
                </text>
                <line x1="530" y1="368" x2="670" y2="368" stroke={GOLD} strokeWidth="0.8" opacity="0.6" />
                <text x="600" y="390" textAnchor="middle" fontFamily="monospace" fontSize="10" letterSpacing="3" fill={VERDIGRIS}>
                  EMBEDDED · WEB · IoT
                </text>
                <g>
                  <circle cx="548" cy="418" r="4" fill="#7dffc4" className={reduced ? '' : 'led-blink'} />
                  <text x="560" y="421" fontFamily="monospace" fontSize="9" fill={PARCHMENT} opacity="0.7">PWR</text>
                  <circle cx="620" cy="418" r="4" fill={GOLD} className={reduced ? '' : 'led-blink-2'} />
                  <text x="632" y="421" fontFamily="monospace" fontSize="9" fill={PARCHMENT} opacity="0.7">RUN</text>
                </g>
              </g>

              {/* Modules */}
              {PANELS.map((p, i) => {
                const s = SLOTS[i];
                const on = hover === p.id || active === p.id;
                const open = () => setActive(p.id);
                return (
                  <g
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${p.label}, ${p.pin}. Open section.`}
                    onClick={open}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}
                    onMouseEnter={() => setHover(p.id)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(p.id)}
                    onBlur={() => setHover(null)}
                    className="mod-in"
                    style={{ cursor: 'pointer', outline: 'none', animationDelay: `${0.25 + i * 0.12}s` }}
                  >
                    <rect
                      x={s.x}
                      y={s.y}
                      width={MODULE_W}
                      height={MODULE_H}
                      rx="10"
                      fill={on ? '#12251f' : '#0b1815'}
                      stroke={on ? '#f0cd7a' : GOLD}
                      strokeWidth={on ? 2.6 : 1.6}
                      style={{ filter: on ? 'url(#glow)' : undefined, transition: 'all .2s' }}
                    />
                    <rect x={s.x + 5} y={s.y + 5} width={MODULE_W - 10} height={MODULE_H - 10} rx="7" fill="none" stroke={GOLD} strokeWidth="0.6" opacity="0.4" />
                    <text x={s.x + 34} y={s.y + 58} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="30" fill={GOLD}>
                      {p.numeral}
                    </text>
                    <line x1={s.x + 68} y1={s.y + 20} x2={s.x + 68} y2={s.y + MODULE_H - 20} stroke={GOLD} strokeWidth="0.8" opacity="0.5" />
                    <text x={s.x + 82} y={s.y + 44} fontFamily="Georgia, 'Times New Roman', serif" fontSize="17" letterSpacing="3" fill={PARCHMENT}>
                      {p.label}
                    </text>
                    <text x={s.x + 82} y={s.y + 64} fontFamily="monospace" fontSize="10" letterSpacing="2" fill={VERDIGRIS}>
                      {p.pin}
                    </text>
                    <circle cx={s.x + MODULE_W - 14} cy={s.y + 14} r="3.5" fill={on ? '#7dffc4' : '#2a4d44'} />
                  </g>
                );
              })}

              {/* Silkscreen footer */}
              <text x="600" y="672" textAnchor="middle" fontFamily="monospace" fontSize="10" letterSpacing="4" fill={PARCHMENT} opacity="0.4">
                SELECT A MODULE  ·  OR CALL ALVERRI  ·  SWITCH TO CLASSIC FOR THE FULL PAGES
              </text>
            </svg>

            {/* Alverri wanders over the board until called */}
            <Alverri
              wander
              callSignal={callSignal}
              onPanel={setActive}
              onMode={(m) => onMode(m)}
            />
          </div>
        </main>
      ) : (
        <main className="relative px-4 pb-44">
          <div className="mx-auto mb-5 max-w-2xl rounded-xl border-2 border-[#c9a24b] bg-[#0a1412] p-5 text-center">
            <p className="font-serif text-3xl tracking-[0.3em] text-[#c9a24b]">ALBERT</p>
            <p className="font-mono text-[11px] tracking-[0.3em] text-[#e8dcc0]/80">BAIDEN-AMISSAH</p>
            <p className="mt-2 font-mono text-[10px] tracking-[0.25em] text-[#3fb8a0]">EMBEDDED · WEB · IoT</p>
          </div>
          <ul className="mx-auto grid max-w-2xl gap-2 sm:grid-cols-2">
            {PANELS.map((p, i) => (
              <li key={p.id} className="mod-in-li" style={{ animationDelay: `${0.15 + i * 0.08}s` }}>
                <button
                  onClick={() => setActive(p.id)}
                  className="flex w-full items-center gap-4 rounded-lg border border-[#c9a24b]/60 bg-[#0b1815] px-4 py-3 text-left"
                >
                  <span className="w-8 font-serif text-2xl text-[#c9a24b]">{p.numeral}</span>
                  <span className="flex-1 font-serif tracking-[0.2em]">{p.label}</span>
                  <span className="font-mono text-[10px] text-[#3fb8a0]">{p.pin}</span>
                </button>
              </li>
            ))}
          </ul>
          <Alverri wander={false} callSignal={callSignal} onPanel={setActive} onMode={(m) => onMode(m)} />
        </main>
      )}

      {/* Section window */}
      {active && activeMeta && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm"
          onClick={() => setActive(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={activeMeta.label}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#c9a24b]/70 bg-[#0d1a17] shadow-[0_30px_90px_rgba(0,0,0,0.8)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#c9a24b]/30 bg-[#0d1a17]/95 px-5 py-3 backdrop-blur">
              <div className="flex items-baseline gap-3">
                <span className="font-serif text-2xl text-[#c9a24b]">{activeMeta.numeral}</span>
                <h2 className="font-serif text-lg tracking-[0.25em]">{activeMeta.label}</h2>
                <span className="hidden font-mono text-[10px] text-[#3fb8a0] sm:inline">{activeMeta.pin}</span>
              </div>
              <div className="flex items-center gap-3">
                {activeMeta.id !== 'cv' && activeMeta.id !== 'journal' && (
                  <button
                    onClick={() => switchClassic(activeMeta.classicId)}
                    className="hidden font-mono text-[10px] tracking-widest text-[#e8dcc0]/60 hover:text-[#e8dcc0] sm:inline"
                  >
                    VIEW AS CLASSIC PAGE →
                  </button>
                )}
                <button ref={closeRef} onClick={() => setActive(null)} aria-label="Close" className="text-[#e8dcc0]/70 hover:text-white">
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="p-5">{body(activeMeta.id)}</div>
          </section>
        </div>
      )}
    </div>
  );
};

export default SystemBoard;
