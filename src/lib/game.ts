import { adminHeaders } from './adminAuth';
import type { Node, Vehicle } from '../../shared/game/engine';
import type { Mode } from './share';

export interface Entry {
  nick: string;
  time: number;
  blocks: number;
  parts?: number;
  score: number;
  par?: boolean;
}

export interface BoardData {
  configured: boolean;
  top: Entry[];
  record: Entry | null;
  total: number;
}

export interface SubmitResult {
  solved: boolean;
  reason?: string;
  time?: number;
  blocks?: number;
  parts?: number;
  saved: boolean;
  improved?: boolean;
  rank?: number;
  beatRecord?: boolean;
  isAdmin?: boolean;
  configured?: boolean;
  detail?: string;
}

export async function fetchBoard(levelId: string, mode: Mode = 'easy'): Promise<BoardData | null> {
  try {
    const r = await fetch(`/api/game?level=${encodeURIComponent(levelId)}&mode=${mode}`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export async function submitRun(levelId: string, nickname: string, program: Node[], vehicle: Vehicle, source?: { lang: 'python' | 'c'; code: string }, mode: Mode = 'easy'): Promise<SubmitResult> {
  try {
    const r = await fetch('/api/game', {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ level: levelId, nickname, program, vehicle, mode, ...(source || {}) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { solved: false, saved: false, detail: j.detail || `Server said ${r.status}` };
    return j;
  } catch {
    return { solved: false, saved: false, detail: 'Could not reach the server.' };
  }
}

export interface AlertEntry {
  t: number;
  nick: string;
  level: string;
  name: string;
  mode?: Mode;
  score: number; // tenths
  record: number; // tenths
  par: boolean;
  emailed: boolean;
  error?: string;
}

export interface AlertsData {
  storage: boolean;
  email: { key: boolean; to: boolean; toMasked: string | null };
  alerts: AlertEntry[];
}

// Admin only: recent record breaks and whether email is configured.
export async function fetchAlerts(): Promise<AlertsData | null> {
  try {
    const r = await fetch('/api/game?alerts=1', { headers: adminHeaders(), cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export async function sendTestEmail(): Promise<{ ok: boolean; error?: string }> {
  try {
    const r = await fetch('/api/game', {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ test: 'email' }),
    });
    if (!r.ok) return { ok: false, error: `Server said ${r.status}` };
    return await r.json();
  } catch {
    return { ok: false, error: 'Could not reach the server.' };
  }
}

export async function removeEntry(levelId: string, nickname: string, mode: Mode = 'easy'): Promise<boolean> {
  try {
    const r = await fetch('/api/game', {
      method: 'DELETE',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ level: levelId, nickname, mode }),
    });
    return r.ok;
  } catch {
    return false;
  }
}
