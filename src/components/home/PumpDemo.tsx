import React, { useEffect, useState } from 'react';

// A working picture of the whole system: well -> pump -> tank -> tap, with an ESP32 in charge.
const LOW = 30;
const HIGH = 85;
const TANK = { x: 250, y: 40, w: 90, h: 120 };

const PumpDemo: React.FC = () => {
  const [tap, setTap] = useState(true);
  const [sim, setSim] = useState({ level: 55, pump: false });
  const { level, pump } = sim;

  useEffect(() => {
    const id = window.setInterval(() => {
      setSim((s) => {
        const next = Math.max(0, Math.min(100, s.level + (s.pump ? 1.4 : 0) - (tap ? 0.6 : 0)));
        // Two limits, so the pump does not flick on and off around one value.
        const on = next < LOW ? true : next >= HIGH ? false : s.pump;
        return { level: next, pump: on };
      });
    }, 100);
    return () => clearInterval(id);
  }, [tap]);

  const waterY = TANK.y + TANK.h * (1 - level / 100);
  const flow = (on: boolean) => (on ? 'pipe-flow' : 'hidden');
  const label = { fill: '#bdb8ab', fontSize: 11 };

  return (
    <>
      <svg viewBox="0 0 420 250" className="theme-dark w-full rounded-lg bg-[#14100d]" role="img" aria-label={`Water tank at ${Math.round(level)} percent, pump ${pump ? 'on' : 'off'}`}>
        {/* ground and well */}
        <rect x="0" y="190" width="420" height="60" fill="#3a2a1d" />
        <rect x="20" y="180" width="62" height="62" fill="#120e0b" stroke="#8b7a68" strokeWidth="3" />
        <rect x="22" y="214" width="58" height="26" fill="#2563eb" opacity=".85" />
        <text x="51" y="140" textAnchor="middle" {...label}>Well</text>

        {/* pipes: well -> pump -> top of tank */}
        <g fill="none" strokeLinejoin="round">
          <path d="M51 222 V150 H128" stroke="#6b7280" strokeWidth="9" />
          <path d="M162 150 H200 V22 H272 V40" stroke="#6b7280" strokeWidth="9" />
          <path d="M51 222 V150 H128 M162 150 H200 V22 H272 V40" stroke="#7cc7ff" strokeWidth="4" className={flow(pump)} />
        </g>
        {pump && <rect x="269" y="40" width="6" height={Math.max(0, waterY - 40)} fill="#7cc7ff" opacity=".8" />}

        {/* pump */}
        <circle cx="145" cy="150" r="20" fill="#1b1c20" stroke={pump ? '#34d399' : '#6b7280'} strokeWidth="3" />
        <g className={pump ? 'pump-spin' : undefined} style={{ transformOrigin: '145px 150px' }} stroke={pump ? '#34d399' : '#6b7280'} strokeWidth="4" strokeLinecap="round">
          <path d="M145 137 V163 M132 150 H158" />
        </g>
        <text x="145" y="185" textAnchor="middle" {...label}>Pump {pump ? 'ON' : 'off'}</text>

        {/* tank */}
        <rect x={TANK.x} y={waterY} width={TANK.w} height={TANK.y + TANK.h - waterY} fill="#2563eb" opacity=".8" />
        <path d={`M${TANK.x} ${TANK.y} V${TANK.y + TANK.h} H${TANK.x + TANK.w} V${TANK.y}`} fill="none" stroke="#e5e7eb" strokeWidth="3" />
        {[[LOW, 'start'], [HIGH, 'stop']].map(([v, t]) => {
          const y = TANK.y + TANK.h * (1 - (v as number) / 100);
          return (
            <g key={t}>
              <line x1={TANK.x} x2={TANK.x + TANK.w} y1={y} y2={y} stroke="#fbbf24" strokeDasharray="4 4" />
              <text x={TANK.x + 4} y={y - 3} fill="#fbbf24" fontSize="9">{t} at {v}%</text>
            </g>
          );
        })}
        <circle cx={TANK.x + TANK.w - 14} cy={waterY} r="6" fill="#ff8a55" />
        <text x={TANK.x + TANK.w / 2} y="182" textAnchor="middle" {...label}>Tank {Math.round(level)}%</text>

        {/* controller and its wires */}
        <path d={`M${TANK.x + TANK.w - 14} ${waterY} V26 H366 V92`} fill="none" stroke="#ff8a55" strokeDasharray="3 3" />
        <path d="M352 114 V232 H145 V190" fill="none" stroke="#34d399" strokeDasharray="3 3" />
        <rect x="352" y="92" width="56" height="34" rx="4" fill="#0b3a2c" stroke="#34d399" />
        <text x="380" y="113" textAnchor="middle" fill="#fff" fontSize="11">ESP32</text>

        {/* tap */}
        <path d="M340 150 H372 V162" fill="none" stroke="#6b7280" strokeWidth="8" />
        {tap && level > 0 && <path d="M372 166 V208" stroke="#7cc7ff" strokeWidth="4" className="pipe-flow" />}
        <text x="388" y="150" {...label}>Tap</text>
      </svg>

      <button type="button" onClick={() => setTap(!tap)} aria-pressed={tap} className="self-start rounded-lg bg-sky-400 px-4 py-2 font-semibold text-slate-950">
        {tap ? 'Close the tap' : 'Open the tap'}
      </button>
      <p className="text-sm text-slate-400">
        {pump
          ? 'The tank ran low, so the ESP32 switched the pump on. It is drawing water from the well.'
          : tap
            ? 'You are using water. When the float drops to the start line, the pump will come on.'
            : 'Nobody is using water, so nothing needs to happen.'}
      </p>
      <pre className="theme-dark overflow-x-auto rounded-lg bg-[#14100d] p-4 font-mono text-xs leading-relaxed text-emerald-200">{`if (level < ${LOW})  digitalWrite(PUMP, HIGH);  // fill\nif (level >= ${HIGH}) digitalWrite(PUMP, LOW);   // full`}</pre>
    </>
  );
};

export default PumpDemo;
