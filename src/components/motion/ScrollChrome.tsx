import React, { useEffect, useRef, useState } from 'react';

const LABELS: Record<string, string> = {
  home: 'Start',
  showcase: 'What this is',
  about: 'About',
  story: 'How I work',
  problems: 'Your problem',
  fix: 'Before and after',
  work: 'Work',
  ai: 'How I use AI',
  learn: 'Learn',
  workshop: 'Build logs',
  bench: 'Build bench',
  builders: 'Build with me',
  journal: 'Journal',
  roadmap: 'Roadmap',
  contact: 'Contact',
  cv: 'Résumé',
};

// A thin progress bar across the top plus a dot rail on the right that shows where you are.
const ScrollChrome: React.FC = () => {
  const bar = useRef<HTMLDivElement>(null);
  const [ids, setIds] = useState<string[]>([]);
  const [active, setActive] = useState('home');

  useEffect(() => {
    const collect = () =>
      setIds(Array.from(document.querySelectorAll<HTMLElement>('main > section[id]')).map((s) => s.id).filter((id) => LABELS[id]));
    collect();
    const t = window.setTimeout(collect, 600);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      // The active section is the last one whose top has crossed 40% of the viewport.
      let current = ids[0] || 'home';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) current = id;
      }
      setActive((a) => (a === current ? a : current));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ids]);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent" aria-hidden>
        <div ref={bar} className="h-full origin-left bg-gradient-to-r from-sky-500 via-sky-300 to-amber-300 shadow-[0_0_12px_rgba(255,138,85,.7)]" style={{ transform: 'scaleX(0)' }} />
      </div>
      <nav aria-label="Page sections" className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 xl:block">
        <ul className="flex flex-col items-end">
          {ids.map((id) => {
            const on = id === active;
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="group flex h-6 min-w-6 items-center justify-end gap-3"
                  aria-label={LABELS[id]}
                  aria-current={on ? 'true' : undefined}
                >
                  <span className={`rounded-md bg-[#1b1c20]/90 px-2 py-0.5 text-xs text-slate-200 shadow transition-all duration-200 ${on ? 'translate-x-0 opacity-100' : 'translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'}`}>
                    {LABELS[id]}
                  </span>
                  <span className={`block rounded-full transition-all duration-300 ${on ? 'h-3 w-3 bg-sky-400 shadow-[0_0_10px_rgba(255,138,85,.9)]' : 'h-2 w-2 bg-slate-600 group-hover:bg-slate-300'}`} />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
};

export default ScrollChrome;
