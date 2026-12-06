import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { LEVELS } from '../../../shared/game/levels';
import { DISTRICTS } from '../../../shared/game/campaign';

interface Props {
  levelId: string;
  onSelect: (id: string) => void;
  done: Record<string, number>;
}

export const ALL_IDS = [...LEVELS.map((l) => l.id), ...Array.from({ length: 100 }, (_, i) => 'c' + (i + 1))];
export const nextId = (id: string) => ALL_IDS[ALL_IDS.indexOf(id) + 1];

const districtOf = (id: string) => {
  if (id.startsWith('c')) return Math.floor((Number(id.slice(1)) - 1) / 25) + 1;
  return 0;
};

const LevelPicker: React.FC<Props> = ({ levelId, onSelect, done }) => {
  const [tab, setTab] = useState(districtOf(levelId));
  const [open, setOpen] = useState(false);
  const idx = ALL_IDS.indexOf(levelId);
  const label = levelId.startsWith('c')
    ? `${DISTRICTS[districtOf(levelId) - 1].name} · level ${levelId.slice(1)} of 100`
    : `Training · level ${idx + 1} of ${LEVELS.length}`;
  const tabs = ['Training', ...DISTRICTS.map((d) => d.name)];
  const doneIn = (t: number) =>
    t === 0
      ? LEVELS.filter((l) => done[l.id]).length
      : Array.from({ length: 25 }, (_, k) => (t - 1) * 25 + k + 1).filter((n) => done['c' + n]).length;

  const btn = (id: string, label: string, title: string) => {
    const sel = id === levelId;
    return (
      <button
        key={id}
        onClick={() => { onSelect(id); setOpen(false); }}
        aria-current={sel}
        title={title}
        className={`relative h-10 min-w-[2.5rem] rounded-md border px-2 text-sm transition-colors ${
          sel ? 'border-[#ff6a2b] bg-[#ff6a2b] font-bold text-[#1a0d06]' : done[id] ? 'border-emerald-500/40 text-emerald-200 hover:border-emerald-400' : 'border-white/15 text-[#ece8df]/80 hover:border-white/40'
        }`}
      >
        {label}
        {done[id] && !sel && <Check size={10} className="absolute right-0.5 top-0.5 text-emerald-300" />}
      </button>
    );
  };

  const bar = (
    <div className="mb-4 flex items-center gap-2">
      <button aria-label="Previous level" disabled={idx <= 0} onClick={() => onSelect(ALL_IDS[idx - 1])} className="h-10 w-10 rounded-md border border-white/15 text-[#ece8df]/80 disabled:opacity-30">
        <ChevronLeft size={18} className="mx-auto" />
      </button>
      <button onClick={() => { setTab(districtOf(levelId)); setOpen((o) => !o); }} aria-expanded={open} className="flex h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-white/15 px-3 text-left text-sm hover:border-white/40">
        <span className="truncate">{label}</span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-[#ece8df]/55">All levels <ChevronDown size={14} className={open ? 'rotate-180' : ''} /></span>
      </button>
      <button aria-label="Next level" disabled={idx >= ALL_IDS.length - 1} onClick={() => onSelect(ALL_IDS[idx + 1])} className="h-10 w-10 rounded-md border border-white/15 text-[#ece8df]/80 disabled:opacity-30">
        <ChevronRight size={18} className="mx-auto" />
      </button>
    </div>
  );
  if (!open) return bar;

  return (
    <div className="mb-5">
      {bar}
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]" role="tablist" aria-label="Level groups">
        {tabs.map((t, i) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`shrink-0 rounded-md px-3 py-2 text-sm ${tab === i ? 'bg-white/15 font-semibold text-white' : 'text-[#ece8df]/60 hover:text-[#ece8df]'}`}
          >
            {t} <span className="text-xs opacity-50">{doneIn(i)}/{i === 0 ? LEVELS.length : 25}</span>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-white/10 bg-[#1b1c20] p-3">
        {tab === 0 ? (
          <>
            <p className="mb-2 text-sm text-[#ece8df]/60">Learn the controls. Hand-made courses, from driving in a line to sensor loops.</p>
            <div className="flex flex-wrap gap-1.5">{LEVELS.map((l, i) => btn(l.id, String(i + 1), `${l.name} (${l.tier})`))}</div>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm text-[#ece8df]/60">{DISTRICTS[tab - 1].blurb} More jobs per level every five levels.</p>
            <div className="space-y-2.5">
              {DISTRICTS[tab - 1].stages.map((st, si) => (
                <div key={st.name} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <div className="w-full sm:w-44">
                    <p className="text-sm font-medium">{st.name}</p>
                    <p className="text-xs text-[#ece8df]/45">{st.tasks.length} {st.tasks.length === 1 ? 'job' : 'jobs'}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {Array.from({ length: 5 }, (_, k) => {
                      const n = (tab - 1) * 25 + si * 5 + k + 1;
                      return btn('c' + n, String(n), `${st.name} ${k + 1}`);
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default LevelPicker;
