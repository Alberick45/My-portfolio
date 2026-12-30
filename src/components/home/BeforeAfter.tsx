import React, { useState } from 'react';

// An illustration with made-up figures: the same shop's Friday, before and after a small system.
const NOTES = [
  { t: 'Mon  bread x14 ??', c: 'left-[6%] top-[10%] -rotate-6' },
  { t: 'Ama owes 35 (paid?)', c: 'left-[40%] top-[6%] rotate-3' },
  { t: 'milk finished!!', c: 'left-[66%] top-[22%] rotate-6' },
  { t: 'Tue total 410… or 470', c: 'left-[12%] top-[46%] rotate-2' },
  { t: 'call supplier', c: 'left-[50%] top-[42%] -rotate-3' },
  { t: 'where is Wed page?', c: 'left-[30%] top-[70%] -rotate-2' },
  { t: 'eggs 2 crates / 3?', c: 'left-[64%] top-[66%] rotate-[8deg]' },
];
const BARS = [42, 58, 49, 70, 88];

const BeforeAfter: React.FC = () => {
  const [x, setX] = useState(55);
  return (
    <section id="fix" className="relative border-t border-white/5 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            Drag to see a <span className="text-sky-400">problem disappear</span>
          </h2>
          <p className="mt-4 text-lg text-slate-400">An example: a small shop adding up its week by hand.</p>
        </div>

        <div className="theme-dark relative mt-8 h-[22rem] select-none overflow-hidden rounded-2xl border border-white/10 md:h-[26rem]">
          {/* after */}
          <div className="absolute inset-0 flex flex-col gap-4 bg-[#101418] p-5 md:p-8">
            <div className="flex justify-end gap-2 text-right md:gap-3">
              {[['Sales', 'GHS 2,940'], ['Owed', 'GHS 35'], ['Low', 'Milk']].map(([k, v]) => (
                <div key={k} className="whitespace-nowrap rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-sm md:px-5 md:py-3 md:text-base">
                  <p className="text-xs text-slate-400">{k}</p>
                  <p className="font-bold text-white md:text-2xl">{v}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-1 items-end gap-3 md:gap-6">
              {BARS.map((h, i) => (
                <div key={h} className="flex h-full flex-1 flex-col justify-end text-center text-xs text-slate-500">
                  <div className="rounded-t-lg bg-gradient-to-t from-emerald-700 to-emerald-400" style={{ height: `${h}%` }} />
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i]}
                </div>
              ))}
            </div>
            <p className="text-right text-sm font-semibold text-emerald-300">Totals ready before you ask.</p>
          </div>

          {/* before, clipped to the left of the handle */}
          <div className="absolute inset-0 bg-[#d9cdb4]" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} aria-hidden>
            {NOTES.map((n) => (
              <span key={n.t} className={`absolute whitespace-nowrap bg-[#f7f0dc] px-3 py-3 text-xs text-slate-900 shadow-lg md:text-base ${n.c}`} style={{ fontFamily: '"Segoe Print", "Comic Sans MS", cursive' }}>{n.t}</span>
            ))}
            <p className="absolute bottom-4 left-5 text-sm font-semibold text-[#7c2d12]">Friday, 9pm. Still adding.</p>
          </div>

          <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky-400 shadow-[0_0_14px_#ff8a55]" style={{ left: `${x}%` }} aria-hidden>
            <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-sky-400 font-bold text-slate-950">⇆</span>
          </div>
          <input type="range" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))} aria-label="Compare before and after" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 focus-visible:opacity-30" style={{ touchAction: 'pan-y' }} />
        </div>
      </div>
    </section>
  );
};

export default BeforeAfter;
