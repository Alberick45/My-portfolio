import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { PROFILE } from '../config/siteContent';
import ShareButton from './ShareButton';
import ChocolateBar from './home/ChocolateBar';
import { go } from './home/go';
import { siteUrl, PORTFOLIO_TEXT } from '../lib/share';

const FIXES = ['a website', 'a mobile app', 'a smart device', 'a dashboard', 'an automation', 'a game'];

// Types each phrase out, holds it, deletes it, moves on.
const useTyped = (words: string[]) => {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [text, setText] = useState(reduced ? words[0] : '');
  useEffect(() => {
    if (reduced) return;
    let w = 0, c = 0, del = false, t = 0;
    let rounds = 0;
    const tick = () => {
      const word = words[w];
      // One pass through the list, then rest on the first phrase so nothing moves forever.
      if (!del && c === word.length - 1 && w === 0 && rounds > 0) { setText(word); return; }
      if (!del) { c++; if (c === word.length) { if (w === words.length - 1) rounds++; del = true; t = window.setTimeout(tick, 1500); setText(word); return; } }
      else { c--; if (c === 0) { del = false; w = (w + 1) % words.length; } }
      setText(word.slice(0, c));
      t = window.setTimeout(tick, del ? 38 : 70);
    };
    t = window.setTimeout(tick, 600);
    return () => clearTimeout(t);
  }, [words, reduced]);
  return text;
};

const Hero: React.FC = () => {
  const typed = useTyped(FIXES);
  const sec = useRef<HTMLElement>(null);

  // Soft light that follows the cursor across the hero.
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
    <section ref={sec} id="home" className="hero relative flex min-h-[92vh] flex-col justify-center overflow-hidden px-5 pb-16 pt-28">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="hero-grid absolute inset-0" />
        <div className="hero-glow absolute inset-0" />
        <div data-parallax="0.12" className="parallax absolute -left-32 top-10 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
        <div data-parallax="-0.08" className="parallax absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-amber-400/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.4fr_1fr] lg:px-8">
        <div>
          <p className="reveal-in mb-6 text-sm text-slate-400">
            {PROFILE.name} · software, app and IoT developer in Ghana · remote welcome
          </p>
          <h1 className="reveal-in text-[2.5rem] font-bold leading-[1.05] tracking-tight text-white sm:text-6xl md:text-[4.3rem] [animation-delay:120ms]">
            Bring me the problem.
            <br />
            <span className="hero-fix">I'll build the fix.</span>
          </h1>
          <p className="reveal-in mt-5 min-h-[2rem] text-xl text-slate-300 sm:text-2xl [animation-delay:300ms]">
            It could be <span className="font-semibold text-sky-400">{typed || ' '}<span className="caret" /></span>
          </p>
          <p className="reveal-in mt-5 max-w-xl text-lg leading-relaxed text-slate-400 [animation-delay:450ms]">
            You don't need to know the technology. Tell me what keeps going wrong or what you wish existed. I use AI to
            move fast, I check and test what it makes, and I explain it to you in plain words.
          </p>
          <div className="reveal-in mt-9 flex flex-wrap items-center gap-3 [animation-delay:600ms]">
            <button onClick={() => go('problems')} className="btn-shine group inline-flex items-center gap-2 rounded-lg bg-sky-400 px-6 py-3.5 font-semibold text-slate-950">
              What's your problem? <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button onClick={() => go('work')} className="rounded-lg border border-slate-600 px-5 py-3.5 font-medium text-slate-100 hover:border-slate-300 hover:bg-white/5">
              See what I've built
            </button>
            <a href={PROFILE.cv} className="inline-flex items-center gap-2 px-2 py-3 font-medium text-slate-300 underline-offset-4 hover:text-white hover:underline">
              <Download size={17} /> Résumé
            </a>
            <ShareButton variant="ghost" label="Know someone with a problem? Share" url={siteUrl()} text={PORTFOLIO_TEXT} />
          </div>
        </div>

        <div className="reveal-in [animation-delay:500ms]">
          <ChocolateBar />
        </div>
      </div>
    </section>
  );
};

export default Hero;
