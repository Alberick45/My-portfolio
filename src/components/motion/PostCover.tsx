import React from 'react';

// Cover for a journal card: the post's first image if it has a usable one, otherwise a small animated scene by category.
const firstImage = (content: string): string | null => {
  const re = /!\[[^\]]*\]\(([^)\s]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    const u = m[1];
    if (/localhost|127\.0\.0\.1/i.test(u) || /\.(mp4|webm|mov|ogg)$/i.test(u)) continue;
    return u;
  }
  return null;
};

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const Scene: React.FC<{ category: string }> = ({ category }) => {
  const calm = reduced();
  const c = category.toLowerCase();
  const stroke = c.includes('hard') ? '#fb923c' : c.includes('life') ? '#a78bfa' : c.includes('reflect') ? '#34d399' : '#38bdf8';
  return (
    <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`pc-${c}`} x1="0" x2="1">
          <stop offset="0" stopColor={stroke} stopOpacity=".18" />
          <stop offset="1" stopColor="#0b1220" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="320" height="120" fill="#0b1220" />
      <rect width="320" height="120" fill={`url(#pc-${c})`} />
      {c.includes('hard') && (
        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round">
          <path id="pc-h1" d="M10 30 H90 L110 50 H200 L220 30 H310" opacity=".55" />
          <path id="pc-h2" d="M10 90 H120 L140 70 H230 L250 90 H310" opacity=".55" />
          <rect x="130" y="40" width="60" height="40" rx="4" fill="#0b1220" />
          <text x="160" y="65" textAnchor="middle" fontSize="11" fill={stroke} stroke="none" fontFamily="monospace">ESP32</text>
          {!calm && [1, 2].map((n) => (
            <circle key={n} r="3.5" fill={stroke} stroke="none"><animateMotion dur={`${3 + n}s`} repeatCount="indefinite"><mpath href={`#pc-h${n}`} /></animateMotion></circle>
          ))}
        </g>
      )}
      {c.includes('dev') && (
        <g fontFamily="monospace" fontSize="11">
          {[['#38bdf8', 'const idea = think();', 22], ['#34d399', 'build(idea);', 44], ['#fbbf24', 'test(); // fix', 66], ['#a78bfa', 'ship();', 88]].map(([col, t, y], i) => (
            <text key={t as string} x="28" y={y as number} fill={col as string} opacity=".9">
              {t}
              {!calm && <animate attributeName="opacity" values="0;0.9;0.9" keyTimes="0;0.2;1" dur="4s" begin={`${i * 0.7}s`} repeatCount="indefinite" />}
            </text>
          ))}
          <rect x="150" y="78" width="7" height="13" fill={stroke}>{!calm && <animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite" />}</rect>
        </g>
      )}
      {c.includes('life') && (
        <g transform="translate(160 62)" fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <rect x="-26" y="-22" width="52" height="40" rx="8" fill="#0b1220" />
          <circle cx="-10" cy="-4" r="5" fill={stroke} stroke="none">{!calm && <animate attributeName="r" values="5;2;5" dur="3.2s" repeatCount="indefinite" />}</circle>
          <circle cx="10" cy="-4" r="5" fill={stroke} stroke="none">{!calm && <animate attributeName="r" values="5;2;5" dur="3.2s" repeatCount="indefinite" />}</circle>
          <path d="M-10 8 H10" />
          <path d="M0 -22 V-34" /><circle cx="0" cy="-37" r="3" fill={stroke}>{!calm && <animate attributeName="opacity" values="1;.2;1" dur="1.6s" repeatCount="indefinite" />}</circle>
          <path d="M-26 -4 H-34 M26 -4 H34" />
        </g>
      )}
      {!c.includes('hard') && !c.includes('dev') && !c.includes('life') && (
        <g fill="none" stroke={stroke} strokeWidth="1.5">
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M0 ${60 + i * 12} Q40 ${40 + i * 12} 80 ${60 + i * 12} T160 ${60 + i * 12} T240 ${60 + i * 12} T320 ${60 + i * 12}`} opacity={0.7 - i * 0.2}>
              {!calm && <animateTransform attributeName="transform" type="translate" values="0 0;-80 0" dur={`${5 + i * 2}s`} repeatCount="indefinite" />}
            </path>
          ))}
        </g>
      )}
    </svg>
  );
};

const PostCover: React.FC<{ content: string; category: string }> = ({ content, category }) => {
  const img = firstImage(content);
  return (
    <div className="theme-dark -mx-6 -mt-6 mb-5 h-36 overflow-hidden rounded-t-xl border-b border-white/5 bg-slate-950">
      {img ? (
        <img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <Scene category={category} />
      )}
    </div>
  );
};

export default PostCover;
