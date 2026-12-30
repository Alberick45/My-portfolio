import React, { useEffect, useRef, useState } from 'react';
import { sendProblem } from './go';
import { goToNextPiece, usePieces, PIECES } from './missingPiece';

const COLS = 4;
const ROWS = 5;

const ChocolateBar: React.FC = () => {
  const { found } = usePieces();
  const [asked, setAsked] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const done = found.length === PIECES.length;

  // Wrap it only once it is on screen, so nobody misses the fold.
  const [wrap, setWrap] = useState(false);
  useEffect(() => {
    const el = bar.current;
    if (!done || !el) return;
    let t = 0;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      t = window.setTimeout(() => setWrap(true), 900);
    }, { threshold: 0.6 });
    seen.observe(el);
    return () => { seen.disconnect(); clearTimeout(t); };
  }, [done]);

  // The bar leans towards the cursor like a real object.
  const lean = (e: React.PointerEvent) => {
    const el = bar.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateX(${8 - y * 14}deg) rotateY(${-10 + x * 18}deg)`;
  };
  const rest = () => bar.current && (bar.current.style.transform = '');

  return (
    <div className="mx-auto w-full max-w-[19rem]" onPointerMove={lean} onPointerLeave={rest}>
      <div style={{ perspective: 1100 }}>
        <div ref={bar} className={`choc-bar ${wrap ? 'choc-wrapped' : ''}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {Array.from({ length: COLS * ROWS }, (_, i) => {
            const piece = PIECES.find((p) => p.cell === i);
            if (!piece) return <span key={i} className="choc-square" style={{ animationDelay: `${0.3 + i * 0.04}s` }} />;
            if (found.includes(piece.id)) return <span key={i} className="choc-square choc-snap" title={piece.title} />;
            return (
              <button key={i} type="button" onClick={() => setAsked(true)} className="choc-gap" aria-label="A piece of the chocolate is missing">?</button>
            );
          })}
          {wrap && (
            <span className="wrap" aria-hidden>
              <span className="foil foil-left" />
              <span className="foil foil-right" />
              <span className="foil foil-bottom" />
              <span className="foil foil-top" />
              <span className="wrap-glint" />
              <span className="sleeve">
                <span className="sleeve-small">Problem</span>
                <strong>Solved</strong>
                <span>You noticed what was missing.</span>
              </span>
              <span className="seal">A.</span>
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 min-h-[6.5rem] text-center text-sm" aria-live="polite">
        {done ? (
          <div className="reveal-in">
            <p className="sr-only">Solved. You noticed what was missing.</p>
            <p className="font-semibold text-amber-200">Notice. Understand. Fix.</p>
            <p className="mt-1 text-slate-400">You closed every gap. What is missing in yours?</p>
            <button type="button" onClick={() => sendProblem('What is missing for me is: ')} className="mt-2 font-semibold text-sky-300 underline underline-offset-4">Tell me</button>
          </div>
        ) : asked || found.length ? (
          <div className="reveal-in">
            <p className="text-slate-300">{found.length} of {PIECES.length} found. The rest fell somewhere down the page.</p>
            <button type="button" onClick={goToNextPiece} className="mt-2 font-semibold text-sky-300 underline underline-offset-4">Go and look</button>
          </div>
        ) : (
          <p className="text-slate-500">Three pieces are missing.</p>
        )}
      </div>
    </div>
  );
};

export default ChocolateBar;
