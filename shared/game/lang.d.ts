import type { Node } from './engine';

export type Lang = 'python' | 'c';
export function parseProgram(
  lang: Lang,
  code: string,
): { program: Node[]; error?: undefined } | { error: { line: number; message: string }; program?: undefined };
