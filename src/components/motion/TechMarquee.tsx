import React from 'react';
import { SKILLS } from '../../config/siteContent';

const ROW_A = SKILLS.flatMap((g) => g.items).filter((_, i) => i % 2 === 0);
const ROW_B = SKILLS.flatMap((g) => g.items).filter((_, i) => i % 2 === 1);

const Row: React.FC<{ items: string[]; reverse?: boolean }> = ({ items, reverse }) => (
  <div className="marquee-row flex overflow-hidden" aria-hidden>
    {[0, 1].map((k) => (
      <ul key={k} className={`marquee-track flex shrink-0 items-center gap-3 pr-3 ${reverse ? 'marquee-rev' : ''}`}>
        {items.map((t) => (
          <li key={t + k} className="whitespace-nowrap rounded-full border border-white/10 bg-[#1b1c20] px-4 py-1.5 text-sm text-slate-300">
            {t}
          </li>
        ))}
      </ul>
    ))}
  </div>
);

// A slow, two-way ticker of the tools I use. Decorative: the real list lives in About.
const TechMarquee: React.FC = () => (
  <div className="relative space-y-3 border-y border-white/5 bg-[#101114] py-6" role="presentation">
    <Row items={ROW_A} />
    <Row items={ROW_B} reverse />
    <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#121316] to-transparent" />
    <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#121316] to-transparent" />
  </div>
);

export default TechMarquee;
