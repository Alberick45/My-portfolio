import React from 'react';
import type { Mode } from '../../lib/share';

const OPTIONS: { key: Mode; label: string; tag: string; text: string }[] = [
  { key: 'easy', label: 'Easy', tag: 'Just program it', text: 'The parts a job needs are fitted for you. Write the program and press Run.' },
  { key: 'hard', label: 'Hard', tag: 'Developer mode', text: 'You choose the sensors, motor, driver and battery. Weight, speed and battery life all matter.' },
  { key: 'extreme', label: 'Extreme', tag: 'Hard + wiring', text: 'Everything from Hard, and you wire every part to the Arduino yourself. One wrong wire and that part is dead.' },
];

interface Props {
  mode: Mode;
  onChange: (m: Mode) => void;
  disabled?: boolean;
}

// Each difficulty has its own leaderboard and its own record, so scores are only compared like for like.
const DifficultyPicker: React.FC<Props> = ({ mode, onChange, disabled }) => {
  const cur = OPTIONS.find((o) => o.key === mode)!;
  return (
    <section aria-label="Difficulty" className="mb-4 rounded-xl border border-white/10 bg-[#1b1c20] p-3">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold text-white">Difficulty</p>
        <div role="radiogroup" aria-label="Difficulty" className="flex overflow-hidden rounded-lg border border-white/15">
          {OPTIONS.map((o) => (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={mode === o.key}
              disabled={disabled}
              onClick={() => onChange(o.key)}
              className={`px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${mode === o.key ? 'bg-[#ff6a2b] text-[#121316]' : 'text-[#ece8df]/75 hover:bg-white/5'}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <span className="text-xs uppercase tracking-wide text-[#ffb08a]">{cur.tag}</span>
      </div>
      <p className="mt-2 text-sm leading-snug text-[#ece8df]/70">
        {cur.text} <span className="text-[#ece8df]/45">{mode === 'easy' ? '' : 'This difficulty has its own leaderboard and record.'}</span>
      </p>
    </section>
  );
};

export default DifficultyPicker;
