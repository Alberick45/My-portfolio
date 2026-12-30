import React, { useEffect, useState } from 'react';
import PumpDemo from './PumpDemo';

const Code: React.FC<{ children: string }> = ({ children }) => (
  <pre className="theme-dark overflow-x-auto rounded-lg bg-[#14100d] p-4 font-mono text-xs leading-relaxed text-emerald-200">{children}</pre>
);
const btn = 'rounded-lg bg-sky-400 px-4 py-2 font-semibold text-slate-950';

const ReactDemo = () => {
  const [n, setN] = useState(0);
  return (
    <>
      <div className="flex items-center gap-5">
        <button type="button" className={btn} onClick={() => setN(n + 1)}>Add to cart</button>
        <span key={n} className="reveal-in text-3xl font-bold text-white">{n}</span>
      </div>
      <Code>{`const [count, setCount] = useState(${n});\n<button onClick={() => setCount(count + 1)}>`}</Code>
    </>
  );
};

const ApiDemo = () => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step !== 1 && step !== 2) return;
    const t = window.setTimeout(() => setStep(step + 1), 900);
    return () => clearTimeout(t);
  }, [step]);
  return (
    <>
      <div className="flex items-center gap-3 text-sm">
        <span className="rounded-lg border border-white/15 px-3 py-2">Your phone</span>
        <span className="relative h-px flex-1 bg-white/20">
          <span className="absolute -top-1.5 h-3 w-3 rounded-full bg-sky-400 shadow-[0_0_10px_#ff8a55] transition-all duration-[900ms]" style={{ left: step === 1 ? 'calc(100% - 12px)' : 0 }} />
        </span>
        <span className="rounded-lg border border-white/15 px-3 py-2">Server</span>
      </div>
      <button type="button" className={`${btn} self-start`} onClick={() => setStep(1)} disabled={step === 1 || step === 2}>Ask for the price</button>
      <Code>{step === 3 ? '{ "item": "bread", "price": 12, "currency": "GHS" }' : step ? 'GET /price/bread …' : '// nothing asked yet'}</Code>
    </>
  );
};

const TOPICS = [
  { name: 'React', plain: 'A way to build screens where you describe what should show, and it updates itself when the data changes.', Demo: ReactDemo },
  { name: 'APIs', plain: 'A waiter between your app and a computer far away: you ask, it fetches, it brings the answer back.', Demo: ApiDemo },
  { name: 'IoT', plain: 'Giving objects senses and hands: a sensor reads the world, a small computer decides, something switches on.', Demo: PumpDemo },
];

const Learn: React.FC = () => {
  const [sel, setSel] = useState(0);
  const { plain, Demo } = TOPICS[sel];
  return (
    <section id="learn" className="relative border-t border-white/5 px-5">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">
            I can <span className="text-sky-400">explain</span> it too
          </h2>
          <p className="mt-4 text-lg text-slate-400">Pick a topic, then play with it.</p>
        </div>
        <div className="mt-8 flex gap-2">
          {TOPICS.map((t, i) => (
            <button key={t.name} type="button" onClick={() => setSel(i)} aria-pressed={i === sel}
              className={`rounded-full border px-5 py-2 ${i === sel ? 'border-sky-400 bg-sky-500/15 font-semibold text-white' : 'border-white/15 text-slate-400'}`}>
              {t.name}
            </button>
          ))}
        </div>
        <div className="panel-workshop mt-6 flex flex-col gap-8 rounded-2xl border border-white/10 p-7 md:flex-row md:p-9">
          <p className="text-2xl leading-snug text-white md:w-2/5">{plain}</p>
          <div key={sel} className="reveal-in flex min-w-0 flex-1 flex-col gap-5">
            <Demo />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Learn;
