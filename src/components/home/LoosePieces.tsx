import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { findPiece, usePieces, PIECES, PLACES } from './missingPiece';

// Squares of chocolate lying in the padding of whichever sections they fell into.
const LoosePieces: React.FC = () => {
  const { found } = usePieces();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;

  return (
    <>
      {PLACES.map((p, i) => {
        const section = document.getElementById(p.section);
        if (!section || found.includes(p.id)) return null;
        return createPortal(
          <button
            type="button"
            data-piece
            onClick={() => findPiece(p.id)}
            aria-label={`Pick up missing piece ${i + 1} of ${PIECES.length}`}
            className="choc-square choc-loose"
            style={{ left: `${p.left}%`, [p.edge]: '0.6rem', rotate: `${p.turn}deg` }}
          />,
          section,
          p.id,
        );
      })}
    </>
  );
};

export default LoosePieces;
