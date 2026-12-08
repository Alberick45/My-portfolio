export type Cond =
  | 'frontClear' | 'itemAhead' | 'binAhead' | 'holding' | 'atGoal' | 'binMatches' | 'crateAhead' | 'slotAhead';

export type Node =
  | { t: 'fwd'; n: number; id?: string }
  | { t: 'left' | 'right' | 'pick' | 'drop'; id?: string }
  | { t: 'repeat'; n: number; body: Node[]; id?: string }
  | { t: 'until'; cond: string; body: Node[]; id?: string }
  | { t: 'if'; cond: string; then: Node[]; else: Node[]; id?: string };

import type { WireProblem } from './wiring';
export type { WireProblem } from './wiring';

export type MotorKey = 'tt' | 'n20' | 'stepper';
export type DriverKey = 'l298n' | 'l293d' | 'tb6612';
export type BatteryKey = 'aa' | 'lipo' | 'nine';

export interface Vehicle {
  gripper: boolean;
  plow: boolean;
  ir: boolean;
  ultrasonic: boolean;
  line: boolean;
  color: boolean;
  turbo: boolean;
  motor: MotorKey;
  driver: DriverKey;
  battery: BatteryKey;
  wired: boolean;
  wiring: Record<string, string>;
}
// The on/off parts (the drivetrain choices are separate).
export type PartKey = 'gripper' | 'plow' | 'ir' | 'ultrasonic' | 'line' | 'color' | 'turbo';

export interface Rig {
  mass: number;
  capacity: number;
  over: number;
  slow: number;
  baseCell: number;
  cell: number;
  turn: number;
  energy: number;
  energyPct: number;
  battery: number;
}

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
  missing: PartKey | null;
  faultCond: string | null;
  missingOptions: PartKey[] | null;
  plowBumps: number;
  wireFault: { part: string; label: string; problems: WireProblem[] } | null;
  energy: number;
  rig: Rig & { carrying: Rig; slowedMoves: number };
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
export const BODY_MASS: number;
export const ITEM_MASS: number;
export const PART_MASS: Record<PartKey, number>;
export const MOTORS: Record<MotorKey, { label: string; cost: number; mass: number; cell: number; turn: number; cap: number; step: number; energy: number; what: string }>;
export const DRIVERS: Record<DriverKey, { label: string; cost: number; mass: number; energyPct: number; capPct: number; what: string }>;
export const BATTERIES: Record<BatteryKey, { label: string; cost: number; mass: number; cap: number; what: string }>;
export const DRIVE_DEFAULTS: { motor: MotorKey; driver: DriverKey; battery: BatteryKey };
export function vehicleStats(v: Partial<Vehicle> | null | undefined, carrying?: boolean): Rig;
export const COND_NEEDS: Record<string, PartKey[]>;
export function condSupported(v: Partial<Vehicle> | null | undefined, cond: string): boolean;
export function cheapestFor(cond: string): PartKey | null;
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
