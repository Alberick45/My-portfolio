import { useEffect, useState } from 'react';

// Anonymous visit counter. Counts a browser once, then just reads the number.
// Returns null while loading or when the counter is not configured / unreachable.
const FLAG = 'visit_counted_v1';

export async function fetchVisitCount(registerVisit = false): Promise<number | null> {
  try {
    const first = registerVisit && !localStorage.getItem(FLAG);
    const res = await fetch('/api/visits', { method: first ? 'POST' : 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    if (first && data.configured) localStorage.setItem(FLAG, '1');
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
