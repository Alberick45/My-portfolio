export type Cond =
  | 'frontClear' | 'itemAhead' | 'binAhead' | 'holding' | 'atGoal' | 'binMatches' | 'crateAhead' | 'slotAhead';

export type Node =
  | { t: 'fwd'; n: number; id?: string }
  | { t: 'left' | 'right' | 'pick' | 'drop'; id?: string }
  | { t: 'repeat'; n: number; body: Node[]; id?: string }
  | { t: 'until'; cond: string; body: Node[]; id?: string }
  | { t: 'if'; cond: string; then: Node[]; else: Node[]; id?: string };

export interface Vehicle {
  gripper: boolean;
  plow: boolean;
  sensor: boolean;
  turbo: boolean;
}
export type PartKey = keyof Vehicle;

export interface Theme {
  // colour -> how the item and its bin are drawn
  colors: Record<string, { item: string; bin: string | null }>;
}

export interface Level {
  id: string;
  name: string;
  tier: string;
  brief: string;
  tip: string;
  map: string[];
  par: Node[];
  theme?: Theme;
  legend?: { color: string; item: string; bin: string }[];
  district?: string;
}

export interface Step {
  x: number;
  y: number;
  d: number;
  held: number;
  t: number;
  ev: string;
  items: [number, number, number][];
  crates: [number, number][];
}

export interface ParsedLevel {
  id: string;
  w: number;
  h: number;
  walls: Set<string>;
  goals: { x: number; y: number }[];
  bins: { x: number; y: number; color: string }[];
  items: { x: number; y: number; color: string }[];
  crates: { x: number; y: number }[];
  targets: { x: number; y: number }[];
  slots: { x: number; y: number }[];
  start: { x: number; y: number; d: number };
}

export interface SimResult {
  solved: boolean;
  reason: string;
  time: number;
  blocks: number;
  parts: number;
  score: number;
  steps: Step[];
}

export const DIRS: number[][];
export const COST: Record<string, number>;
export const CONDS: Cond[];
export const NODE_TYPES: string[];
export const PARTS: Record<PartKey, { cost: number; label: string; what: string }>;
export const LIMITS: { blocks: number; depth: number; repeat: number; fwd: number; budget: number; actions: number };
export function parseLevel(level: Level): ParsedLevel;
export function countBlocks(nodes: Node[]): number;
export function usesConditions(program: Node[]): boolean;
export function usesGripper(program: Node[]): boolean;
export function normalizeVehicle(v?: Partial<Vehicle> | null): Vehicle;
export function partsCost(v?: Partial<Vehicle> | null): number;
export function neededParts(level: Level): { gripper: boolean; plow: boolean };
export function minimalVehicle(level: Level, program: Node[]): Vehicle;
export function validateProgram(program: unknown, vehicle?: Vehicle): string | null;
export function simulate(level: Level, program: Node[], vehicle?: Vehicle): SimResult;
export function formatTime(tenths: number): string;

export const BLOCK_WEIGHT: number;
export function totalOf(r: { time: number; blocks: number; parts?: number }): number;
export function scoreOf(timeTenths: number, blocks: number, parts?: number): number;
export function decodeScore(score: number): { blocks: number; parts: number; time: number };
