import React, { useState } from 'react';
import { MousePointerClick, Play, Trophy, ChevronDown, ArrowDown } from 'lucide-react';

const KEY = 'arena_howto_hidden';

interface Props {
  onJump: () => void;
}

// A plain-language "what do I do here" card. Open for first-time visitors, then it folds away
// to a small button they can reopen. Written for someone who has never programmed.
const HowToPlay: React.FC<Props> = ({ onJump }) => {
  const [open, setOpen] = useState(() => localStorage.getItem(KEY) !== '1');

  const set = (v: boolean) => {
    setOpen(v);
    localStorage.setItem(KEY, v ? '0' : '1');
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => set(true)}
        className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-sm text-[#ece8df]/75 hover:bg-white/5"
      >
        How do I play? <ChevronDown size={14} />
      </button>
    );
  }

  const steps = [
    { icon: MousePointerClick, title: 'Tell the robot what to do', text: 'Tap the orange buttons (like "+ Move forward") to build a list of instructions. That list is your program.' },
    { icon: Play, title: 'Press Run', text: 'The big orange Run button is at the bottom of your screen. Watch the robot follow your list.' },
    { icon: Trophy, title: 'Get a low score', text: 'Reach the finish with fewer instructions and less time. Lowest score wins. Can you beat Albert?' },
  ];

  return (
    <section aria-label="How to play" className="mb-5 rounded-xl border border-[#ff6a2b]/35 bg-[#1b1c20] p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">How to play</h2>
          <p className="text-sm text-[#ece8df]/65">Takes 10 seconds. No coding experience needed.</p>
        </div>
        <button
          type="button"
          onClick={() => set(false)}
          className="shrink-0 rounded-md border border-white/15 px-2.5 py-1 text-xs text-[#ece8df]/75 hover:bg-white/5"
        >
          Got it
        </button>
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-lg bg-[#121316] p-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff6a2b] text-sm font-bold text-[#121316]">{i + 1}</span>
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <s.icon size={14} className="text-[#ffb08a]" /> {s.title}
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-[#ece8df]/70">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => { onJump(); set(false); }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#ff6a2b] px-4 py-2.5 text-sm font-semibold text-[#121316] hover:brightness-110"
        >
          Start: build my program <ArrowDown size={15} />
        </button>
        <details className="text-xs text-[#ece8df]/60">
          <summary className="cursor-pointer select-none underline underline-offset-2">How is the score worked out?</summary>
          <p className="mt-1.5 max-w-md leading-relaxed">
            Score = time the robot takes + 0.6 s for every instruction + the cost of any extra parts you add to the vehicle. Loops
            ("Repeat") count as one instruction however many times they run, so they beat copy-paste. Lower is better.
          </p>
        </details>
      </div>
    </section>
  );
};

export default HowToPlay;
