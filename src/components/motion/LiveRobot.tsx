import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Board from '../arena/Board';
import { getLevel } from '../../../shared/game/levels';
import { minimalVehicle, simulate, countBlocks } from '../../../shared/game/engine';

const DEMO = 'c6';

// The real arena engine, running the reference program on a loop right on the home page.
const LiveRobot: React.FC = () => {
  const level = useMemo(() => getLevel(DEMO)!, []);
  const sim = useMemo(() => simulate(level, level.par, minimalVehicle(level, level.par)), [level]);
  const angles = useMemo(() => {
    let prev = sim.steps[0].d * 90;
    return sim.steps.map((s) => {
      let a = s.d * 90;
      while (a - prev > 180) a -= 360;
      while (a - prev < -180) a += 360;
      prev = a;
      return a;
    });
  }, [sim]);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || reduced) return;
    const last = sim.steps.length - 1;
    const id = window.setInterval(() => setI((n) => (n >= last + 4 ? 0 : n + 1)), 330);
    return () => clearInterval(id);
  }, [visible, reduced, sim]);

  const idx = reduced ? sim.steps.length - 1 : Math.min(i, sim.steps.length - 1);
  const done = idx >= sim.steps.length - 1;

  return (
    <div ref={box} className="overflow-hidden rounded-xl border border-white/10 bg-[#17181b] shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)]">
      <div className="flex items-center gap-2 border-b border-white/10 bg-[#1d1f23] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
        <span className="ml-2 text-xs text-slate-400">arena · {level.name}</span>
        <span className={`ml-auto inline-flex items-center gap-1.5 text-xs ${done ? 'text-emerald-300' : 'text-slate-400'}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${done ? 'bg-emerald-400' : 'animate-pulse bg-sky-400'}`} />
          {done ? 'Course cleared' : 'Running my program'}
        </span>
      </div>
      <div className="p-3 sm:p-4">
        <Board level={level} step={sim.steps[idx]} angle={angles[idx]} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-sm">
        <p className="text-slate-400">
          The robot sorts the cubes into matching bins using a <b className="font-semibold text-slate-200">{countBlocks(level.par)}-block</b> program.
        </p>
        <a
          href="/arena"
          onClick={(e) => {
            e.preventDefault();
            window.history.pushState({}, '', '/arena');
            window.dispatchEvent(new Event('pushstate-changed'));
          }}
          className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200"
        >
          Write one yourself <ArrowRight size={15} />
        </a>
      </div>
    </div>
  );
};

export default LiveRobot;
