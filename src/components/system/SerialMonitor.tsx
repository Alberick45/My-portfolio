import React, { useEffect, useState } from 'react';
import { PROJECTS } from '../../config/siteContent';

const pad = (n: number) => String(n).padStart(2, '0');

// A live serial-monitor strip: uptime on the left, messages typing out one after another.
const SerialMonitor: React.FC<{ visits: number | null }> = ({ visits }) => {
  const msgs = [
    'boot ok, 6 modules online',
    `${PROJECTS.length} projects on the bench`,
    'arena: 111 levels, blocks / python / c',
    'alverri: standing by, tap CALL ME',
    'open to internships: embedded, web, IoT',
    ...(visits !== null ? [`${visits.toLocaleString()} visits so far`] : []),
  ];
  const [text, setText] = useState('');
  const [up, setUp] = useState(0);

  useEffect(() => {
    const t0 = Date.now();
    const id = window.setInterval(() => setUp(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setText(msgs[0]); return; }
    let w = 0, c = 0, t = 0;
    const tick = () => {
      const m = msgs[w % msgs.length];
      c++;
      setText(m.slice(0, c));
      if (c >= m.length) { c = 0; w++; t = window.setTimeout(tick, 2200); } else t = window.setTimeout(tick, 32);
    };
    t = window.setTimeout(tick, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visits]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 border-t border-[#c9a24b]/15 bg-[#050c0b]/85 px-4 py-1.5 font-mono text-[11px] text-[#e8dcc0]/70 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] items-center gap-3 pr-20 md:pr-0">
        <span className="shrink-0 text-[#3fb8a0]">
          UP {pad(Math.floor(up / 3600))}:{pad(Math.floor((up % 3600) / 60))}:{pad(up % 60)}
        </span>
        <span className="text-[#c9a24b]/60">|</span>
        <span className="truncate">
          <span className="text-[#c9a24b]">&gt;</span> {text}<span className="caret" />
        </span>
      </div>
    </div>
  );
};

export default SerialMonitor;
