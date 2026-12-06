import React from 'react';

export type Mode = 'system' | 'classic';

interface Props {
  mode: Mode;
  onChange: (m: Mode) => void;
}

const ModeSwitch: React.FC<Props> = ({ mode, onChange }) => (
  <div
    role="group"
    aria-label="Switch between System and Classic views"
    className="inline-flex rounded-full border border-[#c9a24b]/50 bg-[#0b1513]/80 p-0.5 font-mono text-[11px] tracking-widest"
  >
    {(['system', 'classic'] as Mode[]).map((m) => (
      <button
        key={m}
        type="button"
        onClick={() => onChange(m)}
        aria-pressed={mode === m}
        className={`rounded-full px-3 py-1 uppercase transition-colors ${
          mode === m ? 'bg-[#c9a24b] text-[#0b1513] font-bold' : 'text-[#e8dcc0]/70 hover:text-[#e8dcc0]'
        }`}
      >
        {m}
      </button>
    ))}
  </div>
);

export default ModeSwitch;
