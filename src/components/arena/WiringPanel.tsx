import React from 'react';
import { Check, AlertTriangle } from 'lucide-react';
import type { Vehicle } from '../../../shared/game/engine';
import {
  ANALOG_PINS, PWM_PINS, RAIL_PINS, WIRING_SPEC, exampleWiring, wireKey, wiringReport, type WirePart,
} from '../../../shared/game/wiring';

interface Props {
  vehicle: Vehicle;
  disabled?: boolean;
  onChange: (wiring: Record<string, string>) => void;
}

const DIGITAL_ONLY = Array.from({ length: 12 }, (_, i) => `D${i + 2}`);
const OPTIONAL: WirePart[] = ['ultrasonic', 'ir', 'line', 'color', 'gripper'];

const pinLabel = (p: string) => (PWM_PINS.includes(p) ? `${p} ~PWM` : p);

// Lets the player connect every wire to an Arduino pin. The rules come from shared/game/wiring.js,
// the same file the server uses, so what shows green here really works in the run.
const WiringPanel: React.FC<Props> = ({ vehicle, disabled, onChange }) => {
  const report = wiringReport(vehicle);
  const parts: WirePart[] = ['drive', ...OPTIONAL.filter((p) => vehicle[p as keyof Vehicle])];
  const wiring = vehicle.wiring || {};

  const set = (part: string, signal: string, pin: string) => {
    const next = { ...wiring };
    if (pin) next[wireKey(part, signal)] = pin;
    else delete next[wireKey(part, signal)];
    onChange(next);
  };

  // Who is using each pin right now, for the pin strip.
  const owner: Record<string, string> = {};
  for (const part of parts) {
    for (const s of WIRING_SPEC[part].signals) {
      const pin = wiring[wireKey(part, s.id)];
      if (pin && !RAIL_PINS.includes(pin)) owner[pin] = `${WIRING_SPEC[part].label}: ${s.label}`;
    }
  }
  const strip = [...DIGITAL_ONLY, ...ANALOG_PINS];
  const allOk = parts.every((p) => report[p]?.ok);

  return (
    <div className="mx-2 space-y-3 rounded-lg border border-[#ff6a2b]/30 bg-[#121316] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-white">Arduino Uno wiring</p>
        <span className={`inline-flex items-center gap-1 text-xs ${allOk ? 'text-emerald-300' : 'text-amber-300'}`}>
          {allOk ? <Check size={13} /> : <AlertTriangle size={13} />} {allOk ? 'Everything is wired correctly' : 'Some wires need fixing'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1" aria-label="Pins in use">
        {strip.map((p) => (
          <span
            key={p}
            title={owner[p] ? `${p}: ${owner[p]}` : `${p} is free`}
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${owner[p] ? 'bg-[#ff6a2b] text-[#121316]' : 'bg-white/10 text-[#ece8df]/55'}`}
          >
            {p}{PWM_PINS.includes(p) ? '~' : ''}
          </span>
        ))}
        {RAIL_PINS.map((p) => (
          <span key={p} className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">{p}</span>
        ))}
      </div>

      {parts.map((part) => {
        const spec = WIRING_SPEC[part];
        const st = report[part];
        return (
          <fieldset key={part} className="rounded-md border border-white/10 p-2">
            <legend className="flex items-center gap-1.5 px-1 text-xs font-semibold text-[#ece8df]/85">
              {st?.ok ? <Check size={12} className="text-emerald-400" /> : <AlertTriangle size={12} className="text-amber-300" />} {spec.label}
            </legend>
            <ul className="space-y-1.5">
              {spec.signals.map((s) => {
                const pin = wiring[wireKey(part, s.id)] || '';
                const prob = st?.problems.find((p) => p.signal === s.id);
                return (
                  <li key={s.id}>
                    <label className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#ece8df]/75">{s.label}</span>
                      <select
                        value={pin}
                        disabled={disabled}
                        onChange={(e) => set(part, s.id, e.target.value)}
                        aria-label={`${spec.label} ${s.label}`}
                        className={`w-32 rounded border bg-[#1d1f23] px-1.5 py-1 font-mono text-[11px] ${prob ? 'border-amber-400/60' : pin ? 'border-emerald-500/40' : 'border-white/15'}`}
                      >
                        <option value="">not connected</option>
                        <optgroup label="Digital">
                          {DIGITAL_ONLY.map((p) => <option key={p} value={p}>{pinLabel(p)}</option>)}
                        </optgroup>
                        <optgroup label="Analog">
                          {ANALOG_PINS.map((p) => <option key={p} value={p}>{p}</option>)}
                        </optgroup>
                        <optgroup label="Power">
                          {RAIL_PINS.map((p) => <option key={p} value={p}>{p}</option>)}
                        </optgroup>
                      </select>
                    </label>
                    {prob && <p className="mt-0.5 text-[11px] leading-snug text-amber-300">{prob.msg}</p>}
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(exampleWiring(parts.filter((p) => p !== 'drive')))}
          className="rounded-md border border-white/20 px-2.5 py-1 text-xs hover:bg-white/5 disabled:opacity-40"
        >
          Show me a working layout (hint)
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange({})}
          className="rounded-md border border-white/20 px-2.5 py-1 text-xs hover:bg-white/5 disabled:opacity-40"
        >
          Clear all wires
        </button>
      </div>
      <p className="text-[11px] leading-snug text-[#ece8df]/45">
        Rules: motor speed and the gripper signal need a ~PWM pin, the line sensor needs an analog pin, every signal needs its own pin, sensors take power from 5V and every part needs a GND.
      </p>
    </div>
  );
};

export default WiringPanel;
