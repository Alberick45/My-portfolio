import React, { useMemo } from 'react';
import { parseLevel, type Level, type Step } from '../../../shared/game/engine';

const S = 64; // px per cell in SVG space

const PALETTE: Record<string, { fill: string; dark: string }> = {
  red: { fill: '#d93a3a', dark: '#8f1f1f' },
  blue: { fill: '#2f6fe0', dark: '#1b3f8a' },
  yellow: { fill: '#f2c230', dark: '#a37d0e' },
  green: { fill: '#3fae4a', dark: '#1f6b28' },
};

interface Props {
  level: Level;
  step: Step;
  angle: number; // continuous robot rotation in degrees
}

// The arena is drawn to resemble a robotics-competition field: white tiles with black grid
// lines, coloured start/finish pads, cubes to collect and bins to deliver them into.
const Board: React.FC<Props> = ({ level, step, angle }) => {
  const L = useMemo(() => parseLevel(level), [level]);
  const W = L.w * S;
  const H = L.h * S;
  const cx = (x: number) => x * S + S / 2;
  const cy = (y: number) => y * S + S / 2;

  const heldColor = step.held >= 0 ? L.items[step.held].color : null;

  return (
    <svg
      viewBox={`-10 -10 ${W + 20} ${H + 20}`}
      className="h-auto w-full rounded-lg"
      role="img"
      aria-label={`Arena: ${level.name}. ${level.brief}`}
    >
      <defs>
        <pattern id="tile" width={S} height={S} patternUnits="userSpaceOnUse">
          <rect width={S} height={S} fill="#f4f4ef" />
          <rect x="1" y="1" width={S - 2} height={S - 2} fill="none" stroke="#d6d6cf" strokeWidth="1" />
        </pattern>
        <pattern id="wallhatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#2b2f36" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="#3a3f48" strokeWidth="3" />
        </pattern>
        <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* border + floor */}
      <rect x="-8" y="-8" width={W + 16} height={H + 16} rx="6" fill="#16191f" />
      <rect x="0" y="0" width={W} height={H} fill="url(#tile)" />

      {/* black grid lines */}
      {Array.from({ length: L.w + 1 }).map((_, i) => (
        <line key={'v' + i} x1={i * S} y1="0" x2={i * S} y2={H} stroke="#15171c" strokeWidth="2.5" />
      ))}
      {Array.from({ length: L.h + 1 }).map((_, i) => (
        <line key={'h' + i} x1="0" y1={i * S} x2={W} y2={i * S} stroke="#15171c" strokeWidth="2.5" />
      ))}

      {/* start pad */}
      <rect x={L.start.x * S + 3} y={L.start.y * S + 3} width={S - 6} height={S - 6} fill="#1d9a8a" opacity="0.9" />
      <text x={cx(L.start.x)} y={cy(L.start.y) + 22} textAnchor="middle" fontSize="10" fontWeight="700" fill="#e6fffb" fontFamily="monospace">
        START
      </text>

      {/* finish pads */}
      {L.goals.map((g, i) => (
        <g key={'g' + i}>
          <rect x={g.x * S + 3} y={g.y * S + 3} width={S - 6} height={S - 6} fill="#e8643a" />
          <rect x={g.x * S + 9} y={g.y * S + 9} width={S - 18} height={S - 18} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />
          <text x={cx(g.x)} y={cy(g.y) + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" fontFamily="monospace">
            FINISH
          </text>
        </g>
      ))}

      {/* crate targets and build spots */}
      {L.targets.map((t, i) => (
        <g key={'t' + i} stroke="#ff6a2b" strokeWidth="4" fill="none" strokeLinecap="round">
          <rect x={t.x * S + 6} y={t.y * S + 6} width={S - 12} height={S - 12} />
          <path d={`M${t.x * S + 18} ${t.y * S + 18} L${t.x * S + S - 18} ${t.y * S + S - 18} M${t.x * S + S - 18} ${t.y * S + 18} L${t.x * S + 18} ${t.y * S + S - 18}`} />
        </g>
      ))}
      {L.slots.map((t, i) => (
        <rect key={'s' + i} x={t.x * S + 6} y={t.y * S + 14} width={S - 12} height={S - 28} fill="none" stroke="#2f7be0" strokeWidth="3" strokeDasharray="6 5" />
      ))}

      {/* walls */}
      {Array.from(L.walls).map((k) => {
        const [x, y] = k.split(',').map(Number);
        return <rect key={k} x={x * S} y={y * S} width={S} height={S} fill="url(#wallhatch)" />;
      })}

      {/* bins */}
      {L.bins.map((b, i) => {
        const p = PALETTE[b.color];
        const done = step.items.filter((it, idx) => it[2] === 2 && L.items[idx].color === b.color && it[0] === b.x && it[1] === b.y).length;
        return (
          <g key={'b' + i} filter="url(#shadow)">
            <circle cx={cx(b.x)} cy={cy(b.y)} r={S * 0.36} fill={p.fill} stroke={p.dark} strokeWidth="3" />
            <circle cx={cx(b.x)} cy={cy(b.y)} r={S * 0.26} fill={p.dark} opacity="0.55" />
            {done > 0 && <rect x={cx(b.x) - 11} y={cy(b.y) - 11} width="22" height="22" rx="3" fill={p.fill} stroke="#fff" strokeWidth="1.5" />}
          </g>
        );
      })}

      {/* crates */}
      {(step.crates || []).map((c, i) => (
        <g key={'c' + i} filter="url(#shadow)">
          <rect x={c[0] * S + 6} y={c[1] * S + 6} width={S - 12} height={S - 12} rx="3" fill="#a9794a" stroke="#6f4b2b" strokeWidth="3" />
          <path d={`M${c[0] * S + 6} ${c[1] * S + 6} L${c[0] * S + S - 6} ${c[1] * S + S - 6} M${c[0] * S + S - 6} ${c[1] * S + 6} L${c[0] * S + 6} ${c[1] * S + S - 6}`} stroke="#6f4b2b" strokeWidth="3" />
        </g>
      ))}

      {/* cubes on the floor */}
      {step.items.map((it, i) => {
        if (it[2] !== 0) return null;
        const p = PALETTE[L.items[i].color];
        return (
          <g key={'i' + i} filter="url(#shadow)">
            <rect x={cx(it[0]) - 15} y={cy(it[1]) - 15} width="30" height="30" rx="4" fill={p.fill} stroke={p.dark} strokeWidth="2.5" />
            <rect x={cx(it[0]) - 8} y={cy(it[1]) - 8} width="16" height="16" rx="2" fill="none" stroke="#fff" opacity="0.35" />
          </g>
        );
      })}

      {/* robot */}
      <g
        style={{
          transform: `translate(${cx(step.x)}px, ${cy(step.y)}px) rotate(${angle}deg)`,
          transition: 'transform 0.22s ease-in-out',
        }}
        filter="url(#shadow)"
      >
        {/* wheels */}
        <rect x="-22" y="-20" width="9" height="16" rx="2" fill="#0d0f13" />
        <rect x="13" y="-20" width="9" height="16" rx="2" fill="#0d0f13" />
        <rect x="-22" y="6" width="9" height="16" rx="2" fill="#0d0f13" />
        <rect x="13" y="6" width="9" height="16" rx="2" fill="#0d0f13" />
        {/* chassis */}
        <rect x="-16" y="-20" width="32" height="42" rx="5" fill="#4a5160" stroke="#232831" strokeWidth="2" />
        <rect x="-10" y="-8" width="20" height="18" rx="3" fill="#2e3440" />
        <circle cx="0" cy="1" r="3" fill="#7dffc4" />
        {/* arm pointing forward (up before rotation) */}
        <rect x="-10" y="-34" width="20" height="16" rx="2" fill="#f2c230" stroke="#a37d0e" strokeWidth="2" />
        <rect x="-10" y="-34" width="5" height="10" fill="#a37d0e" />
        <rect x="5" y="-34" width="5" height="10" fill="#a37d0e" />
        {heldColor && (
          <rect x="-7" y="-31" width="14" height="14" rx="2" fill={PALETTE[heldColor].fill} stroke="#fff" strokeWidth="1.5" />
        )}
      </g>
    </svg>
  );
};

export default Board;
