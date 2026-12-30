import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from 'lucide-react';
import type { Bench } from './benchScene';

const PARTS: Record<string, { name: string; does: string }> = {
  chip: { name: 'ESP32 module', does: 'The brain. It runs the code and has Wi-Fi and Bluetooth built in.' },
  usb: { name: 'USB socket', does: 'Powers the board and is how new code gets onto it.' },
  pins: { name: 'Pins', does: 'Where sensors, motors and pumps are plugged in.' },
  buttons: { name: 'Buttons', does: 'One restarts the board, the other puts it in upload mode.' },
  caps: { name: 'Capacitors', does: 'Tiny reservoirs that keep the power steady.' },
  led: { name: 'Light', does: 'The quickest way to see that your code is alive.' },
};

const tool = 'flex h-9 min-w-9 items-center justify-center rounded-lg border border-white/15 bg-[#1b1c20]/90 px-2 text-sm text-slate-100 backdrop-blur hover:border-sky-400';

// The 3D scene is loaded only when the section is close to the screen.
const BuildBench: React.FC = () => {
  const host = useRef<HTMLDivElement>(null);
  const bench = useRef<Bench | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [reason, setReason] = useState('');
  const [exploded, setExploded] = useState(false);
  const [part, setPart] = useState<string | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        import('./benchScene')
          .then(({ createBench }) => {
            if (dead) return;
            bench.current = createBench(el, window.matchMedia('(prefers-reduced-motion: reduce)').matches, setPart);
            setState('ready');
          })
          .catch((err: unknown) => {
            if (dead) return;
            setReason(err instanceof Error ? err.message : String(err));
            setState('failed');
          });
      },
      { rootMargin: '500px' },
    );
    io.observe(el);
    return () => {
      dead = true;
      io.disconnect();
      bench.current?.dispose();
      bench.current = null;
    };
  }, []);

  const toggle = () => {
    bench.current?.setExploded(!exploded);
    setExploded(!exploded);
  };
  const reset = () => {
    bench.current?.reset();
    setExploded(false);
    setPart(null);
  };

  return (
    <section id="bench" className="relative overflow-hidden border-t border-white/5 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold text-white md:text-4xl">The build <span className="text-sky-400">bench</span></h2>
          <p className="mt-3 text-slate-400">
            A board like the ones in my devices, modelled entirely in code. Drag to turn it and click a part to see what it does.
          </p>
        </div>
        <div className="theme-dark relative mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0f1012] shadow-[0_40px_90px_-40px_rgba(0,0,0,.9)]">
          <div ref={host} className="h-[24rem] w-full cursor-grab active:cursor-grabbing md:h-[min(34rem,68vh)]" role="img" aria-label="3D model of an ESP32 development board on a wooden bench" />
          {state !== 'ready' && (
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center font-mono text-sm text-slate-400">
              {state === 'loading' ? 'soldering…' : `3D could not start in this browser. ${reason}`}
            </p>
          )}
          {state === 'ready' && (
            <>
              <div className="absolute left-3 right-3 top-3 flex flex-wrap items-center justify-end gap-2">
                <button type="button" className={tool} onClick={() => bench.current?.turn(-0.5)} aria-label="Turn left"><ChevronLeft size={16} /></button>
                <button type="button" className={tool} onClick={() => bench.current?.turn(0.5)} aria-label="Turn right"><ChevronRight size={16} /></button>
                <button type="button" className={tool} onClick={() => bench.current?.zoom(0.85)} aria-label="Zoom in"><Plus size={16} /></button>
                <button type="button" className={tool} onClick={() => bench.current?.zoom(1.18)} aria-label="Zoom out"><Minus size={16} /></button>
                <button type="button" className={tool} onClick={reset} aria-label="Reset view"><RotateCcw size={15} /></button>
                <button type="button" className={tool} onClick={toggle} aria-pressed={exploded}>
                  {exploded ? 'Put back' : 'Explode'}
                </button>
              </div>
              {part && (
                <p key={part} role="status" className="reveal-in pointer-events-none absolute bottom-3 left-3 max-w-xs rounded-xl border border-sky-400/50 bg-[#121316]/95 p-4 text-sm text-slate-300">
                  <b className="block text-base text-white">{PARTS[part].name}</b>
                  {PARTS[part].does}
                </p>
              )}
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(PARTS).map(([id, p]) => (
            <button key={id} type="button" onClick={() => { bench.current?.select(id); setPart(id); }} aria-pressed={part === id}
              className={`rounded-full border px-3.5 py-1.5 text-sm ${part === id ? 'border-sky-400 bg-sky-500/15 text-white' : 'border-white/15 text-slate-400 hover:border-white/40'}`}>
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BuildBench;
