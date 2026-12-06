export type Cond = 'frontClear' | 'itemAhead' | 'binAhead' | 'holding' | 'atGoal' | 'binMatches';

export type Node =
  | { t: 'fwd'; n: number; id?: string }
  | { t: 'left' | 'right' | 'pick' | 'drop'; id?: string }
  | { t: 'repeat'; n: number; body: Node[]; id?: string }
  | { t: 'until'; cond: string; body: Node[]; id?: string }
  | { t: 'if'; cond: string; then: Node[]; else: Node[]; id?: string };

export interface Level {
  id: string;
  name: string;
  tier: string;
  brief: string;
  tip: string;
  map: string[];
  par: Node[];
  goal?: 'reach' | 'deliver';
}

export interface Step {
  x: number;
  y: number;
  d: number;
  held: number;
  t: number;
  ev: string;
  items: [number, number, number][];
}

export interface ParsedLevel {
  id: string;
  w: number;
  h: number;
  walls: Set<string>;
  goals: { x: number; y: number }[];
  bins: { x: number; y: number; color: string }[];
  items: { x: number; y: number; color: string }[];
  start: { x: number; y: number; d: number };
  goal: 'reach' | 'deliver';
}

export interface SimResult {
  solved: boolean;
  reason: string;
  time: number;
  blocks: number;
  score: number;
  steps: Step[];
}

export const DIRS: number[][];
export const COST: Record<string, number>;
export const CONDS: Cond[];
export const NODE_TYPES: string[];
export const LIMITS: { blocks: number; depth: number; repeat: number; fwd: number; budget: number; actions: number };
export function parseLevel(level: Level): ParsedLevel;
export function countBlocks(nodes: Node[]): number;
export function validateProgram(program: unknown): string | null;
export function simulate(level: Level, program: Node[]): SimResult;
export function formatTime(tenths: number): string;
