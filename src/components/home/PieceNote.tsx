import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { go, sendProblem } from './go';
import { dismissNote, goToNextPiece, usePieces, PIECES } from './missingPiece';

// Pops up where you are when a piece is picked up, so the page never yanks you away.
const PieceNote: React.FC = () => {
  const { found, last } = usePieces();
  const done = found.length === PIECES.length;
  const piece = PIECES.find((p) => p.id === last);

  useEffect(() => {
    if (!last || done) return;
    const t = window.setTimeout(dismissNote, 9000);
    return () => clearTimeout(t);
  }, [last, done]);

  if (!piece) return null;
  const act = (fn: () => void) => () => { dismissNote(); fn(); };

  return (
    <div role="status" className="fixed inset-x-0 bottom-16 z-[60] flex justify-center px-4">
      <div key={piece.id} className="theme-dark reveal-in relative w-full max-w-sm rounded-2xl border border-amber-300/40 bg-[#1b1310]/95 p-5 pr-10 shadow-2xl backdrop-blur">
        <button type="button" onClick={dismissNote} aria-label="Close" className="absolute right-3 top-3 text-slate-400 hover:text-white"><X size={16} /></button>
        <p className="text-xs text-amber-200/80">Piece {found.length} of {PIECES.length}</p>
        <p className="mt-1 text-xl font-bold text-white">{piece.title}</p>
        <p className="mt-1 text-slate-300">{piece.line}</p>
        {done ? (
          <>
            <p className="mt-3 font-semibold text-amber-200">The bar is whole. You think like a problem solver.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" onClick={act(() => sendProblem('I found all three pieces. My problem is: '))} className="rounded-lg bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950">Bring me yours</button>
              <button type="button" onClick={act(() => go('home'))} className="text-sm text-slate-300 underline underline-offset-4">See it wrapped</button>
            </div>
          </>
        ) : (
          <button type="button" onClick={act(goToNextPiece)} className="mt-3 text-sm font-semibold text-sky-300 underline underline-offset-4">Find the next one</button>
        )}
      </div>
    </div>
  );
};

export default PieceNote;
