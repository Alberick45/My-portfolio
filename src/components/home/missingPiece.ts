import { useSyncExternalStore } from 'react';

// The hook: three squares are missing from the chocolate bar and lie around the page.
// Finding each one shows a step of how a problem gets solved.
export const PIECES = [
  { id: 'notice', cell: 6, title: 'Notice', line: 'Something is off. Most people walk past it; you did not.' },
  { id: 'understand', cell: 9, title: 'Understand', line: 'The first description is rarely the whole problem, so I ask before I build.' },
  { id: 'fix', cell: 18, title: 'Fix', line: 'Build the smallest thing that helps, test it, then improve it.' },
] as const;

export type PieceId = (typeof PIECES)[number]['id'];

let state: { found: PieceId[]; last: PieceId | null } = { found: [], last: null };
const listeners = new Set<() => void>();
const set = (next: typeof state) => {
  state = next;
  listeners.forEach((l) => l());
};

export const findPiece = (id: PieceId) => {
  if (!state.found.includes(id)) set({ found: [...state.found, id], last: id });
};
export const dismissNote = () => set({ ...state, last: null });

export const usePieces = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );

/** Scroll to the first piece still lying around. */
export const goToNextPiece = () =>
  document.querySelector('[data-piece]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
