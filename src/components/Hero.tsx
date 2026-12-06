import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Gamepad2, ChevronDown } from 'lucide-react';
import { PROFILE } from '../config/siteContent';
import LiveRobot from './motion/LiveRobot';
import ShareButton from './ShareButton';
import { siteUrl, PORTFOLIO_TEXT } from '../lib/share';

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const FACTS: [string, string][] = [
  ['Studying', 'B.Sc. Computer Science & Engineering, UMaT (Level 400)'],
  ['Previously', 'IoT Head at Aaenics'],
  ['Recent wins', '1st at the UMaT Hackathon, Best Notebook at the Ghana Robotics Competition 2025'],
  ['Looking for', 'An internship in embedded web, software or IoT'],
];

const ROLES = ['smart devices', 'web dashboards', 'firmware', 'mobile apps', 'robot games'];

// Types each phrase out, holds it, deletes it, moves on.
const useTyped = (words: string[]) => {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [text, setText] = useState(reduced ? words[0] : '');
  useEffect(() => {
    if (reduced) return;
    let w = 0, c = 0, del = false, t = 0;
    const tick = () => {
      const word = words[w];
      if (!del) { c++; if (c === word.length) { del = true; t = window.setTimeout(tick, 1500); setText(word); return; } }
      else { c--; if (c === 0) { del = false; w = (w + 1) % words.length; } }
      setText(word.slice(0, c));
      t = window.setTimeout(tick, del ? 38 : 70);
    };
    t = window.setTimeout(tick, 600);
    return () => clearTimeout(t);
  }, [words, reduced]);
  return text;
};

const Word: React.FC<{ children: string; i: number; accent?: boolean }> = ({ children, i, accent }) => (
  <span className="hero-word inline-block overflow-hidden align-bottom">
    <span className={`inline-block ${accent ? 'text-sky-400' : ''}`} style={{ animationDelay: `${120 + i * 90}ms` }}>
      {children}&nbsp;
    </span>
  </span>
);

const Hero: React.FC = () => {
  const typed = useTyped(ROLES);
  const sec = useRef<HTMLElement>(null);

  // Glow that follows the cursor across the hero.
  useEffect(() => {
    const el = sec.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const on = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--hx', `${e.clientX - r.left}px`);
      el.style.setProperty('--hy', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', on, { passive: true });
    return () => el.removeEventListener('pointermove', on);
  }, []);

  return (
    <section ref={sec} id="home" className="hero relative flex min-h-[92vh] flex-col justify-center overflow-hidden px-5 pb-20 pt-32">
      {/* backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="hero-grid absolute inset-0" />
        <div className="hero-glow absolute inset-0" />
        <div data-parallax="0.12" className="parallax absolute -left-32 top-10 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
        <div data-parallax="-0.08" className="parallax absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-amber-400/10 blur-3xl" />
        <svg className="absolute inset-0 h-full w-full opacity-60" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
          {[
            'M0 620 H260 L320 560 H620 L680 620 H1200',
            'M0 180 H180 L240 240 H520 L560 200 H1200',
            'M300 800 V700 L360 640 H900 L960 700 V800',
          ].map((d, i) => (
            <g key={i} fill="none" stroke="#ff8a55" strokeWidth="1.4" strokeLinejoin="round">
              <path id={`ht-${i}`} d={d} opacity=".1" />
              <circle r="3.5" fill="#ffd2b0">
                <animateMotion dur={`${9 + i * 3}s`} repeatCount="indefinite" begin={`${i * 1.5}s`}><mpath href={`#ht-${i}`} /></animateMotion>
              </circle>
            </g>
          ))}
        </svg>
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:px-8">
        <div>
          <p className="reveal-in mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-sm text-emerald-200">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
            Open to internships
          </p>
          <h1 className="text-[2.4rem] font-bold leading-[1.04] tracking-tight text-white sm:text-6xl md:text-7xl">
            <Word i={0}>{PROFILE.short}</Word>
            <Word i={1}>builds</Word>
            <br />
            <span className="hero-word inline-block overflow-hidden align-bottom">
              <span className="inline-block whitespace-nowrap text-sky-400" style={{ animationDelay: '300ms' }}>
                {typed || ' '}<span className="caret" />
              </span>
            </span>
            <br />
            <Word i={4}>that</Word>
            <Word i={5}>actually</Word>
            <Word i={6}>ship.</Word>
          </h1>
          <p className="reveal-in mt-8 max-w-xl text-lg leading-relaxed text-slate-300 [animation-delay:700ms]">
            I'm {PROFILE.name}, a fourth-year Computer Science and Engineering student in Ghana. I take an idea all the way from a
            sketch to something people can hold, tap and use: the circuit, the code and the website.
          </p>
          <div className="reveal-in mt-10 flex flex-wrap items-center gap-3 [animation-delay:900ms]">
            <button
              onClick={() => go('showcase')}
              className="btn-shine group inline-flex items-center gap-2 rounded-lg bg-sky-400 px-6 py-3.5 font-semibold text-slate-950 shadow-[0_10px_30px_-8px_rgba(255,138,85,.6)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-8px_rgba(255,138,85,.75)]"
            >
              See what I can do <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </button>
            <a href={PROFILE.cv} className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-5 py-3.5 font-medium text-slate-100 transition-colors hover:border-slate-300 hover:bg-white/5">
              <Download size={17} /> Résumé
            </a>
            <a
              href="/arena"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/arena');
                window.dispatchEvent(new Event('pushstate-changed'));
              }}
              className="inline-flex items-center gap-2 px-2 py-3 font-medium text-slate-300 underline-offset-4 hover:text-white hover:underline"
            >
              <Gamepad2 size={17} /> Try to beat my robot
            </a>
            <ShareButton variant="ghost" label="Share this site" url={siteUrl()} text={PORTFOLIO_TEXT} />
          </div>
        </div>

        <div className="reveal-in [animation-delay:500ms]">
          <div className="hero-float">
            <LiveRobot />
          </div>
        </div>
      </div>

      <dl className="reveal-in relative mx-auto mt-20 grid w-full max-w-6xl lg:px-8 lg:[&>*]:pr-4 gap-x-8 gap-y-6 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4 [animation-delay:1100ms]">
        {FACTS.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-slate-500">{k}</dt>
            <dd className="mt-1 leading-snug text-slate-100">{v}</dd>
          </div>
        ))}
      </dl>

      <button onClick={() => go('showcase')} aria-label="Scroll down" className="scroll-cue absolute bottom-5 left-1/2 hidden -translate-x-1/2 text-slate-500 hover:text-slate-200 md:block">
        <ChevronDown size={26} />
      </button>
    </section>
  );
};

export default Hero;
