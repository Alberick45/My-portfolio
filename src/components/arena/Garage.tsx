import React from 'react';
import { BATTERIES, COND_NEEDS, DRIVERS, MOTORS, PARTS, vehicleStats, type PartKey, type Vehicle } from '../../../shared/game/engine';
import { COND_DOCS } from './commands';
import WiringPanel from './WiringPanel';
import type { Mode } from '../../lib/share';

interface Props {
  mode: Mode;
  fitted: Vehicle; // the vehicle that will really run (in Easy this includes the parts fitted for you)
  chosen: Vehicle;
  needs: Partial<Record<PartKey, boolean>>;
  onChange: (v: Vehicle) => void;
  disabled?: boolean;
}

const GROUPS: { title: string; keys: PartKey[] }[] = [
  { title: 'Tools', keys: ['gripper', 'plow', 'turbo'] },
  { title: 'Sensors', keys: ['ir', 'ultrasonic', 'line', 'color'] },
];

// What each part lets the program read, taken from the same table the engine uses.
const reads = (k: PartKey): string[] =>
  Object.entries(COND_NEEDS)
    .filter(([, parts]) => parts.includes(k))
    .map(([cond]) => COND_DOCS[cond]);

interface Choice {
  key: string;
  label: string;
  cost: number;
  mass: number;
  what: string;
}

// One "pick exactly one" group (motor, driver or battery).
const Pick: React.FC<{ title: string; value: string; options: Choice[]; disabled?: boolean; onPick: (k: string) => void }> = ({ title, value, options, disabled, onPick }) => (
  <fieldset className="px-2">
    <legend className="mb-1 text-xs font-semibold text-[#ece8df]/80">{title}</legend>
    <div className="space-y-1">
      {options.map((o) => (
        <label key={o.key} className={`flex cursor-pointer items-start gap-2.5 rounded-md border px-2.5 py-1.5 ${value === o.key ? 'border-[#ff6a2b]/60 bg-[#ff6a2b]/10' : 'border-white/10 hover:bg-white/5'}`}>
          <input type="radio" name={title} checked={value === o.key} disabled={disabled} onChange={() => onPick(o.key)} className="mt-1 accent-[#ff6a2b]" />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{o.label}</span>
              <span className="shrink-0 text-xs text-[#ece8df]/50">{o.mass} g · {o.cost ? `+${(o.cost / 10).toFixed(1)}` : 'free'}</span>
            </span>
            <span className="block text-xs leading-relaxed text-[#ece8df]/55">{o.what}</span>
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);

const Garage: React.FC<Props> = ({ mode, fitted, chosen, needs, onChange, disabled }) => {
  const total =
    (Object.keys(PARTS) as PartKey[]).reduce((s, k) => s + (chosen[k] ? PARTS[k].cost : 0), 0) +
    MOTORS[chosen.motor].cost + DRIVERS[chosen.driver].cost + BATTERIES[chosen.battery].cost;
  if (mode === 'easy') {
    const auto = (Object.keys(PARTS) as PartKey[]).filter((k) => fitted[k] && k !== 'turbo');
    const cost = (Object.keys(PARTS) as PartKey[]).reduce((s, k) => s + (fitted[k] ? PARTS[k].cost : 0), 0);
    return (
      <details id="garage" open={typeof window !== 'undefined' && window.innerWidth >= 1024} className="scroll-mt-4 rounded-lg border border-white/10 bg-[#1b1c20]">
        <summary className="flex cursor-pointer select-none items-center justify-between px-3 py-2.5 text-sm font-semibold">
          <span>Garage</span>
          <span className="text-xs font-normal text-[#ece8df]/55">parts add {(cost / 10).toFixed(1)} to your score</span>
        </summary>
        <div className="space-y-3 border-t border-white/10 p-3 text-sm">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#ece8df]/40">Fitted for you</p>
            {auto.length === 0 ? (
              <p className="text-[#ece8df]/60">Nothing needed yet. Add blocks and the right parts appear here.</p>
            ) : (
              <ul className="space-y-1">
                {auto.map((k) => (
                  <li key={k} className="flex items-baseline justify-between gap-2">
                    <span>{PARTS[k].label}</span>
                    <span className="text-xs text-[#ece8df]/50">+{(PARTS[k].cost / 10).toFixed(1)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-md px-1 py-1.5 hover:bg-white/5">
            <input type="checkbox" checked={!!chosen.turbo} disabled={disabled} onChange={(e) => onChange({ ...chosen, turbo: e.target.checked })} className="mt-1 h-4 w-4 accent-[#ff6a2b]" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2"><span className="font-medium">{PARTS.turbo.label}</span><span className="text-xs text-[#ece8df]/50">+{(PARTS.turbo.cost / 10).toFixed(1)}</span></span>
              <span className="block text-xs leading-relaxed text-[#ece8df]/55">{PARTS.turbo.what}</span>
            </span>
          </label>
          <p className="text-xs leading-snug text-[#ece8df]/45">Want to pick the sensors, motor and battery yourself? Switch to Hard.</p>
        </div>
      </details>
    );
  }
  const rig = vehicleStats(chosen, false);
  const loaded = vehicleStats(chosen, true);
  const pct = Math.min(100, Math.round((loaded.mass / rig.capacity) * 100));
  return (
    <details id="garage" open={typeof window !== 'undefined' && window.innerWidth >= 1024} className="scroll-mt-4 rounded-lg border border-white/10 bg-[#1b1c20]">
      <summary className="flex cursor-pointer select-none items-center justify-between px-3 py-2.5 text-sm font-semibold">
        <span>Garage</span>
        <span className="text-xs font-normal text-[#ece8df]/55">parts add {(total / 10).toFixed(1)} to your score</span>
      </summary>
      <div className="space-y-3 border-t border-white/10 p-3">
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-[#ece8df]/40">{g.title}</p>
            <ul className="space-y-1">
              {g.keys.map((k) => {
                // Nothing is fitted for you. A part the job needs is only flagged, so you can see what happens without it.
                const hinted = !!needs[k] && !chosen[k];
                const r = g.title === 'Sensors' ? reads(k) : [];
                return (
                  <li key={k}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-white/5">
                      <input
                        type="checkbox"
                        checked={!!chosen[k]}
                        disabled={disabled}
                        onChange={(e) => onChange({ ...chosen, [k]: e.target.checked })}
                        className="mt-1 h-4 w-4 accent-[#ff6a2b]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="font-medium">
                            {PARTS[k].label}
                            {hinted && <span className="ml-2 text-xs font-normal text-[#ff9a6b]">this level has {k === 'gripper' ? 'items to carry' : 'crates to push'}</span>}
                          </span>
                          <span className="shrink-0 text-xs text-[#ece8df]/50">+{(PARTS[k].cost / 10).toFixed(1)}</span>
                        </span>
                        <span className="block text-xs leading-relaxed text-[#ece8df]/55">{PARTS[k].what}</span>
                        {r.length > 0 && <span className="mt-0.5 block text-[11px] leading-snug text-[#ffb08a]/80">Can read: {r.join(', ')}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <div>
          <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-[#ece8df]/40">Drivetrain</p>
          <div className="space-y-3">
            <Pick title="Motor" value={chosen.motor} disabled={disabled} onPick={(k) => onChange({ ...chosen, motor: k as Vehicle['motor'] })}
              options={(Object.keys(MOTORS) as (keyof typeof MOTORS)[]).map((k) => ({ key: k, ...MOTORS[k] }))} />
            <Pick title="Motor driver" value={chosen.driver} disabled={disabled} onPick={(k) => onChange({ ...chosen, driver: k as Vehicle['driver'] })}
              options={(Object.keys(DRIVERS) as (keyof typeof DRIVERS)[]).map((k) => ({ key: k, ...DRIVERS[k] }))} />
            <Pick title="Battery" value={chosen.battery} disabled={disabled} onPick={(k) => onChange({ ...chosen, battery: k as Vehicle['battery'] })}
              options={(Object.keys(BATTERIES) as (keyof typeof BATTERIES)[]).map((k) => ({ key: k, ...BATTERIES[k] }))} />
          </div>
          <div className="mx-2 mt-3 rounded-md border border-white/10 bg-[#121316] p-2.5 text-xs leading-relaxed text-[#ece8df]/75" aria-live="polite">
            <p>
              <b className="text-white">Weight:</b> {rig.mass} g empty, {loaded.mass} g carrying an item. Your motor and driver move up to <b className="text-white">{rig.capacity} g</b> at full speed.
            </p>
            <div className="my-1.5 h-2 overflow-hidden rounded bg-white/10" role="img" aria-label={`Load ${pct} percent of the limit`}>
              <div className={`h-full ${loaded.mass > rig.capacity ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
            </div>
            <p>
              <b className="text-white">Speed:</b> {(rig.cell / 10).toFixed(1)} s per cell{loaded.cell !== rig.cell ? ` (${(loaded.cell / 10).toFixed(1)} s while carrying)` : ''}
              {loaded.over > 0 ? <span className="text-rose-300"> · overloaded by {loaded.over} g, so it is slower</span> : null}
            </p>
            <p><b className="text-white">Battery:</b> {rig.battery.toLocaleString()} units</p>
          </div>
        </div>
        {mode === 'extreme' && (
          <div>
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-[#ece8df]/40">Wiring</p>
            <p className="mb-2 px-2 text-xs leading-relaxed text-[#ece8df]/55">Connect each wire to the right Arduino pin. A wrong wire means that part does not work, and the run shows exactly which wire is wrong.</p>
            <WiringPanel vehicle={{ ...chosen, wired: true }} disabled={disabled} onChange={(wiring) => onChange({ ...chosen, wiring })} />
          </div>
        )}
        <p className="px-2 text-[11px] leading-snug text-[#ece8df]/45">
          A sensor you do not fit still lets you add the block, but the robot stops there when it runs and tells you what it could not read.
        </p>
      </div>
    </details>
  );
};

export default Garage;
