import React, { useEffect, useRef, useState } from 'react';
import LoosePiece from './LoosePiece';

const STEPS = [
  { t: 'Understand', me: 'I ask questions until I can say your problem back to you.', ai: 'Helps me research what already exists.' },
  { t: 'Design', me: 'I choose what to build, and what to leave out.', ai: 'Suggests options and points out gaps.' },
  { t: 'Build', me: 'I direct the work and read what comes back.', ai: 'Writes much of the code, quickly.' },
  { t: 'Test', me: 'I try it on real devices and fix what is wrong.', ai: 'Helps hunt for bugs and edge cases.' },
  { t: 'Hand over', me: 'I show you how it works, in plain words.', ai: 'Helps draft the guide, which I check.' },
];

// Steps advance on their own while visible; choosing one stops the autoplay.
const WithAI: React.FC = () => {
  const [sel, setSel] = useState(0);
  const [auto, setAuto] = useState(true);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!auto || !box.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(id);
      if (e.isIntersecting) id = window.setInterval(() => setSel((s) => (s + 1) % STEPS.length), 2800);
    });
    io.observe(box.current);
    return () => { io.disconnect(); clearInterval(id); };
  }, [auto]);

  return (
    <section id="ai" className="relative border-t border-white/5 px-5">
      <LoosePiece id="understand" className="bottom-[0.6rem] right-[14%] -rotate-12" />
      <div className="mx-auto max-w-6xl" ref={box}>
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            AI is my power tool. <span className="text-sky-400">I'm the builder.</span>
          </h2>
          <p className="mt-4 text-lg text-slate-400">
            It lets me build much faster. It does not decide what you need. This site was built with Claude Code.
          </p>
        </div>

        <div className="relative mt-12">
          <div className="absolute left-0 right-0 top-5 hidden h-px bg-white/10 md:block" aria-hidden />
          <div className="absolute left-0 top-5 hidden h-px bg-sky-400 shadow-[0_0_10px_#ff8a55] transition-all duration-700 md:block" style={{ width: `${(sel / STEPS.length) * 100 + 10}%` }} aria-hidden />
          <ol className="relative flex flex-wrap gap-2 md:flex-nowrap md:justify-between">
            {STEPS.map((s, i) => (
              <li key={s.t} className="md:flex-1">
                <button type="button" onClick={() => { setSel(i); setAuto(false); }} aria-current={i === sel} className="flex items-center gap-2 md:flex-col md:items-start">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-500 ${i <= sel ? 'border-sky-400 bg-[#2a1b14] text-sky-200' : 'border-white/15 bg-[#17181b] text-slate-500'}`}>{i + 1}</span>
                  <span className={i === sel ? 'font-semibold text-white' : 'text-slate-500'}>{s.t}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div key={sel} className="reveal-in mt-8 flex flex-col gap-4 sm:flex-row">
          <div className="flex-1 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-6">
            <p className="text-sm font-semibold text-sky-300">What I do</p>
            <p className="mt-2 text-xl text-white">{STEPS[sel].me}</p>
          </div>
          <div className="flex-1 rounded-2xl border border-white/10 bg-slate-900/60 p-6">
            <p className="text-sm font-semibold text-slate-400">What AI does</p>
            <p className="mt-2 text-xl text-slate-300">{STEPS[sel].ai}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WithAI;
