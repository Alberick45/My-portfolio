export type SignalKind = 'pwm' | 'digital' | 'analog' | '5v' | 'gnd';
export interface SignalSpec { id: string; label: string; kind: SignalKind }
export type WirePart = 'drive' | 'ultrasonic' | 'ir' | 'line' | 'color' | 'gripper';

export const DIGITAL_PINS: string[];
export const PWM_PINS: string[];
export const ANALOG_PINS: string[];
export const RAIL_PINS: string[];
export const ALL_PINS: string[];
export const WIRING_SPEC: Record<WirePart, { label: string; signals: SignalSpec[] }>;
export const wireKey: (part: string, signal: string) => string;
export function cleanWiring(w: unknown): Record<string, string>;
export function exampleWiring(parts: string[]): Record<string, string>;
export interface WireProblem { signal: string; label: string; msg: string }
export interface WireStatus { ok: boolean; label: string; problems: WireProblem[] }
export function wiringReport(vehicle: unknown): Partial<Record<WirePart, WireStatus>>;
