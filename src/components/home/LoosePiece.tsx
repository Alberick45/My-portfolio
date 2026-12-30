import React from 'react';
import { findPiece, usePieces, PIECES, type PieceId } from './missingPiece';

// A square of chocolate lying in a section, until someone picks it up.
const LoosePiece: React.FC<{ id: PieceId; className: string }> = ({ id, className }) => {
  const { found } = usePieces();
  if (found.includes(id)) return null;
  const n = PIECES.findIndex((p) => p.id === id) + 1;
  return (
    <button type="button" data-piece onClick={() => findPiece(id)} aria-label={`Pick up missing piece ${n} of ${PIECES.length}`} className={`choc-square choc-loose ${className}`} />
  );
};

export default LoosePiece;
