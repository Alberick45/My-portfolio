import React from 'react';
import { PARTS, type PartKey, type Vehicle } from '../../../shared/game/engine';

interface Props {
  chosen: Vehicle;
  needs: Partial<Record<PartKey, boolean>>;
  onChange: (v: Vehicle) => void;
  disabled?: boolean;
}

const ORDER: PartKey[] = ['gripper', 'plow', 'sensor', 'turbo'];

const Garage: React.FC<Props> = ({ chosen, needs, onChange, disabled }) => {
  const total = ORDER.reduce((s, k) => s + ((chosen[k] || needs[k]) ? PARTS[k].cost : 0), 0);
  return (
    <details open={typeof window !== 'undefined' && window.innerWidth >= 1024} className="rounded-lg border border-white/10 bg-[#1b1c20]">
      <summary className="flex cursor-pointer select-none items-center justify-between px-3 py-2.5 text-sm font-semibold">
        <span>Garage</span>
        <span className="text-xs font-normal text-[#ece8df]/55">parts add {(total / 10).toFixed(1)} to your score</span>
      </summary>
      <ul className="space-y-1.5 border-t border-white/10 p-3">
        {ORDER.map((k) => {
          const required = !!needs[k];
          const on = required || chosen[k];
          return (
            <li key={k}>
              <label className={`flex items-start gap-3 rounded-md px-2 py-1.5 ${required ? 'opacity-90' : 'cursor-pointer hover:bg-white/5'}`}>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={required || disabled}
                  onChange={(e) => onChange({ ...chosen, [k]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#ff6a2b]"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{PARTS[k].label}{required && <span className="ml-2 text-xs font-normal text-[#ff9a6b]">needed for this level</span>}</span>
                    <span className="shrink-0 text-xs text-[#ece8df]/50">+{(PARTS[k].cost / 10).toFixed(1)}</span>
                  </span>
                  <span className="block text-xs leading-relaxed text-[#ece8df]/55">{PARTS[k].what}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </details>
  );
};

export default Garage;
