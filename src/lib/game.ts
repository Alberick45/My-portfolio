import { adminHeaders } from './adminAuth';
import type { Node, Vehicle } from '../../shared/game/engine';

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

export async function fetchBoard(levelId: string): Promise<BoardData | null> {
  try {
    const r = await fetch(`/api/game?level=${encodeURIComponent(levelId)}`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export async function submitRun(levelId: string, nickname: string, program: Node[], vehicle: Vehicle, source?: { lang: 'python' | 'c'; code: string }): Promise<SubmitResult> {
  try {
    const r = await fetch('/api/game', {
      method: 'POST',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ level: levelId, nickname, program, vehicle, ...(source || {}) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { solved: false, saved: false, detail: j.detail || `Server said ${r.status}` };
    return j;
  } catch {
    return { solved: false, saved: false, detail: 'Could not reach the server.' };
  }
}

export async function removeEntry(levelId: string, nickname: string): Promise<boolean> {
  try {
    const r = await fetch('/api/game', {
      method: 'DELETE',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ level: levelId, nickname }),
    });
    return r.ok;
  } catch {
    return false;
  }
}
