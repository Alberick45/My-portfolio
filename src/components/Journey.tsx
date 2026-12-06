import React, { useEffect, useRef, useState } from 'react';
import { PencilRuler, Cpu, Code2, Rocket } from 'lucide-react';

const STEPS = [
  {
    icon: PencilRuler,
    title: 'Sketch it',
    body: 'Every project starts with a question: who is this for and what should it do? I draw it, write it down and model parts in Fusion 360 before touching a wire.',
    tag: 'Plan · CAD',
  },
  {
    icon: Cpu,
    title: 'Wire it',
    body: 'Then the hardware: an ESP32 board, sensors, a keypad, a fingerprint reader, motors. I test each piece on its own so that faults are easy to find later.',
    tag: 'ESP32 · Sensors',
  },
  {
    icon: Code2,
    title: 'Code it',
    body: 'Firmware in C++ makes the device behave. A web dashboard and an API let people see and control it from anywhere. Claude Code speeds up the typing; I own the design.',
    tag: 'C++ · React · APIs',
  },
  {
    icon: Rocket,
    title: 'Ship it',
    body: 'Finally it goes live: deployed, tested with real people and documented, so it keeps working after I stop looking at it. Sanitary Hub Pro went this whole way.',
    tag: 'Deploy · Test · Document',
  },
];

// A scroll-driven story. The rail fills as you read, and the current step lights up.
const Journey: React.FC = () => {
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height - vh * 0.3;
      const p = Math.min(1, Math.max(0, (vh * 0.55 - r.top) / total));
      setProgress(p);
      const items = el.querySelectorAll<HTMLElement>('[data-step]');
      let a = 0;
      items.forEach((it, i) => { if (it.getBoundingClientRect().top < vh * 0.55) a = i; });
      setActive(a);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const Active = STEPS[active].icon;

  return (
    <section id="story" className="relative border-t border-white/5 py-24">
      <div className="container mx-auto px-5">
        <div className="mb-14 max-w-2xl" data-reveal="up">
          <p className="mb-3 text-sm font-medium text-sky-400">How I work</p>
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            From an idea to a <span className="text-sky-400">working device</span>.
          </h2>
        </div>

        <div ref={wrap} className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
          {/* sticky visual */}
          <div className="hidden lg:block">
            <div className="sticky top-32">
              <div className="relative aspect-square max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#17181b]">
                <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
                  {[40, 70, 100, 130, 160].map((v) => (
                    <g key={v} stroke="rgba(255,255,255,.05)">
                      <line x1={v} y1="0" x2={v} y2="200" />
                      <line x1="0" y1={v} x2="200" y2={v} />
                    </g>
                  ))}
                  <circle cx="100" cy="100" r="62" fill="none" stroke="rgba(255,138,85,.25)" strokeDasharray="3 5" className="ring-spin" style={{ transformOrigin: '100px 100px' }} />
                  <circle cx="100" cy="100" r="62" fill="none" stroke="#ff8a55" strokeWidth="2" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} transform="rotate(-90 100 100)" />
                </svg>
                <div key={active} className="absolute inset-0 flex flex-col items-center justify-center gap-4 [animation:pop-in_.5s_cubic-bezier(.16,1,.3,1)_both]">
                  <span className="inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-sky-500/15 text-sky-400 shadow-[0_0_60px_rgba(255,138,85,.25)]">
                    <Active size={46} strokeWidth={1.6} />
                  </span>
                  <span className="text-sm font-medium text-slate-300">{STEPS[active].tag}</span>
                </div>
                <span className="absolute left-5 top-5 text-xs tabular-nums text-slate-500">Step {active + 1} of {STEPS.length}</span>
              </div>
            </div>
          </div>

          {/* steps */}
          <ol className="relative space-y-10 lg:space-y-0">
            <span className="absolute bottom-6 left-[1.4rem] top-6 w-px bg-white/10" aria-hidden />
            <span className="absolute left-[1.4rem] top-6 w-px origin-top bg-sky-400 shadow-[0_0_10px_rgba(255,138,85,.8)]" style={{ height: 'calc(100% - 3rem)', transform: `scaleY(${progress})` }} aria-hidden />
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const on = i <= active;
              return (
                <li key={s.title} data-step className="relative pl-16 lg:min-h-[48vh] lg:pt-4">
                  <span className={`absolute left-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all duration-500 lg:top-4 ${on ? 'border-sky-400 bg-sky-500/20 text-sky-300 shadow-[0_0_24px_rgba(255,138,85,.45)]' : 'border-white/15 bg-[#17181b] text-slate-500'}`}>
                    <Icon size={19} />
                  </span>
                  <div className={`transition-all duration-500 ${i === active ? 'translate-x-0 opacity-100' : 'opacity-55 lg:translate-x-1'}`}>
                    <p className="text-sm tabular-nums text-sky-400">0{i + 1}</p>
                    <h3 className="mb-3 mt-1 text-2xl font-semibold text-white md:text-3xl">{s.title}</h3>
                    <p className="max-w-lg text-lg leading-relaxed text-slate-400">{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Journey;
