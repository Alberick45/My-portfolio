import { useEffect, useState } from 'react';

// Anonymous visit counter. Counts a browser once, then just reads the number.
// Returns null while loading or when the counter is not configured / unreachable.
const FLAG = 'visit_counted_v1';
const NUMBER_KEY = 'visitor_number_v1';

/** A stable anonymous number for this browser: the real visit number when known, else a random one. */
export function getVisitorNumber(): number {
  try {
    const saved = Number(localStorage.getItem(NUMBER_KEY));
    if (Number.isInteger(saved) && saved > 0) return saved;
    const n = 10000 + Math.floor(Math.random() * 90000);
    localStorage.setItem(NUMBER_KEY, String(n));
    return n;
  } catch {
    return 10000 + Math.floor(Math.random() * 90000);
  }
}

export async function fetchVisitCount(registerVisit = false): Promise<number | null> {
  try {
    const first = registerVisit && !localStorage.getItem(FLAG);
    const res = await fetch('/api/visits', { method: first ? 'POST' : 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    if (first && data.configured) {
      localStorage.setItem(FLAG, '1');
      // The count returned by the first call is this visitor's own number.
      if (typeof data.count === 'number') localStorage.setItem(NUMBER_KEY, String(data.count));
    }
    return typeof data.count === 'number' ? data.count : null;
  } catch {
    return null;
  }
}

let registered: Promise<number | null> | null = null;

export function useVisitCount(): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    registered = registered ?? fetchVisitCount(true);
    registered.then(setCount);
  }, []);
  return count;
}
