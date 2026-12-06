import React, { useEffect, useState } from 'react';

const LINES: [string, string][] = [
  ['ALBERT·32 bootloader v1.0', ''],
  ['checking flash', 'OK'],
  ['mounting portfolio.fs', 'OK'],
  ['loading arena, 111 levels', 'OK'],
  ['starting alverri', 'OK'],
  ['signal on all traces', 'READY'],
];
const FLAG = 'boot_seen';

export const bootAlreadySeen = () => {
  try {
    return sessionStorage.getItem(FLAG) === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
};

// A short power-on screen, shown once per visit. Any key, click or tap skips it.
const BootSequence: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [n, setN] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const finish = () => {
      try { sessionStorage.setItem(FLAG, '1'); } catch { /* private mode */ }
      setLeaving(true);
      window.setTimeout(onDone, 420);
    };
    const timers: number[] = [];
    LINES.forEach((_, i) => timers.push(window.setTimeout(() => setN(i + 1), 220 + i * 260)));
    timers.push(window.setTimeout(finish, 220 + LINES.length * 260 + 500));
    const skip = () => { timers.forEach(clearTimeout); finish(); };
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, [onDone]);

  return (
    <div
      role="status"
      aria-label="Starting"
      className={`fixed inset-0 z-[80] flex items-center justify-center bg-[#030807] px-6 transition-opacity duration-[420ms] ${leaving ? 'opacity-0' : 'opacity-100'}`}
    >
      <div className="w-full max-w-md font-mono text-[12px] leading-7 text-[#e8dcc0]/80">
        <p className="mb-5 font-serif text-2xl tracking-[0.3em] text-[#c9a24b]">ALBERT·32</p>
        {LINES.slice(0, n).map(([t, s], i) => (
          <p key={t} className="flex gap-3" style={{ animation: 'boot-line .25s ease-out both' }}>
            <span className="text-[#3fb8a0]">{String(i).padStart(2, '0')}</span>
            <span className="flex-1 truncate">{t}</span>
            {s && <span className="text-[#7dffc4]">[ {s} ]</span>}
          </p>
        ))}
        <div className="mt-5 h-[3px] w-full overflow-hidden rounded bg-white/10">
          <div className="h-full bg-[#c9a24b] transition-[width] duration-300" style={{ width: `${(n / LINES.length) * 100}%` }} />
        </div>
        <p className="mt-4 text-[10px] tracking-[0.3em] text-[#e8dcc0]/35">TAP OR PRESS ANY KEY TO SKIP</p>
      </div>
    </div>
  );
};

export default BootSequence;
