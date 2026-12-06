import type { Node } from '../../../shared/game/engine';

// Read-only text views of the block program. They show how the same logic looks in
// Python and in Arduino-style C, as a bridge towards the text-coding levels.

const PY_COND: Record<string, string> = {
  frontClear: 'front_clear()',
  itemAhead: 'item_ahead()',
  binAhead: 'bin_ahead()',
  holding: 'holding()',
  atGoal: 'at_goal()',
  binMatches: 'bin_matches()',
  crateAhead: 'crate_ahead()',
  slotAhead: 'slot_ahead()',
};

const C_COND: Record<string, string> = {
  frontClear: 'frontClear()',
  itemAhead: 'itemAhead()',
  binAhead: 'binAhead()',
  holding: 'holding()',
  atGoal: 'atGoal()',
  binMatches: 'binMatches()',
  crateAhead: 'crateAhead()',
  slotAhead: 'slotAhead()',
};

const cond = (map: Record<string, string>, raw: string, notWord: string) =>
  raw.startsWith('!') ? `${notWord}${map[raw.slice(1)]}` : map[raw];

export function toPython(program: Node[], depth = 0): string {
  const pad = '    '.repeat(depth);
  if (!program.length) return pad + 'pass\n';
  let out = '';
  for (const n of program) {
    switch (n.t) {
      case 'fwd': out += `${pad}forward(${n.n})\n`; break;
      case 'left': out += `${pad}turn_left()\n`; break;
      case 'right': out += `${pad}turn_right()\n`; break;
      case 'pick': out += `${pad}pick()\n`; break;
      case 'drop': out += `${pad}drop()\n`; break;
      case 'repeat': out += `${pad}for _ in range(${n.n}):\n${toPython(n.body, depth + 1)}`; break;
      case 'until': out += `${pad}while not ${cond(PY_COND, n.cond, 'not ')}:\n${toPython(n.body, depth + 1)}`; break;
      case 'if':
        out += `${pad}if ${cond(PY_COND, n.cond, 'not ')}:\n${toPython(n.then, depth + 1)}`;
        if (n.else.length) out += `${pad}else:\n${toPython(n.else, depth + 1)}`;
        break;
    }
  }
  return out;
}

function cBody(program: Node[], depth: number): string {
  const pad = '  '.repeat(depth);
  let out = '';
  for (const n of program) {
    switch (n.t) {
      case 'fwd': out += `${pad}forward(${n.n});\n`; break;
      case 'left': out += `${pad}turnLeft();\n`; break;
      case 'right': out += `${pad}turnRight();\n`; break;
      case 'pick': out += `${pad}pick();\n`; break;
      case 'drop': out += `${pad}drop();\n`; break;
      case 'repeat': out += `${pad}for (int i = 0; i < ${n.n}; i++) {\n${cBody(n.body, depth + 1)}${pad}}\n`; break;
      case 'until': out += `${pad}while (!(${cond(C_COND, n.cond, '!')})) {\n${cBody(n.body, depth + 1)}${pad}}\n`; break;
      case 'if':
        out += `${pad}if (${cond(C_COND, n.cond, '!')}) {\n${cBody(n.then, depth + 1)}${pad}}`;
        out += n.else.length ? ` else {\n${cBody(n.else, depth + 1)}${pad}}\n` : '\n';
        break;
    }
  }
  return out;
}

export function toC(program: Node[]): string {
  return `void mission() {\n${cBody(program, 1) || '  // empty\n'}}\n\nvoid setup() {\n  robotBegin();\n  mission();\n}\n\nvoid loop() {}\n`;
}
