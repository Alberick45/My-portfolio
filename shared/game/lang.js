// Text modes for the arena: a small, safe subset of Python and Arduino-style C.
// Source text is translated into the same block tree the simulator already runs, so scoring,
// validation and the server-side re-check are identical for blocks, Python and C.
// Nothing here ever executes user code.
//
// parseProgram(lang, code) -> { program } | { error: { line, message } }

const CMD_PY = { forward: 'fwd', turn_left: 'left', turn_right: 'right', pick: 'pick', drop: 'drop' };
const CMD_C = { forward: 'fwd', turnLeft: 'left', turnRight: 'right', pick: 'pick', drop: 'drop' };
const COND_PY = {
  front_clear: 'frontClear', item_ahead: 'itemAhead', bin_ahead: 'binAhead', holding: 'holding',
  at_goal: 'atGoal', bin_matches: 'binMatches', crate_ahead: 'crateAhead', slot_ahead: 'slotAhead',
};
const COND_C = {
  frontClear: 'frontClear', itemAhead: 'itemAhead', binAhead: 'binAhead', holding: 'holding',
  atGoal: 'atGoal', binMatches: 'binMatches', crateAhead: 'crateAhead', slotAhead: 'slotAhead',
};
const MAX_CODE = 8000;
const FWD_MAX = 9;
const REPEAT_MAX = 30;

class ParseError extends Error {
  constructor(line, message) { super(message); this.line = line; }
}

const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const closest = (name, options) => {
  let best = null;
  for (const o of options) {
    const d = lev(name.toLowerCase(), o.toLowerCase());
    if (d <= 3 && (!best || d < best.d)) best = { o, d };
  }
  return best ? best.o : null;
};
const unknown = (line, what, name, options) => {
  const hint = closest(name, options);
  return new ParseError(line, `Unknown ${what} "${name}".${hint ? ` Did you mean ${hint}?` : ` Available: ${options.join(', ')}.`}`);
};

const checkFwd = (line, n) => {
  if (!Number.isInteger(n) || n < 1 || n > FWD_MAX) throw new ParseError(line, `forward() takes a whole number from 1 to ${FWD_MAX}.`);
  return n;
};
const checkRepeat = (line, n) => {
  if (!Number.isInteger(n) || n < 1 || n > REPEAT_MAX) throw new ParseError(line, `A loop can repeat 1 to ${REPEAT_MAX} times.`);
  return n;
};

const neg = (cond) => (cond.startsWith('!') ? cond.slice(1) : '!' + cond);

// ---------------------------------------------------------------- Python
function parsePython(code) {
  const raw = code.split('\n');
  const lines = [];
  raw.forEach((text, i) => {
    const noComment = text.replace(/#.*$/, '').replace(/\s+$/, '');
    if (!noComment.trim()) return;
    const lead = /^[ \t]*/.exec(noComment)[0].replace(/\t/g, '    ').length;
    lines.push({ no: i + 1, indent: lead, text: noComment.trim() });
  });
  let pos = 0;

  const condOf = (no, expr) => {
    let e = expr.trim();
    let negated = false;
    while (/^not\s+/.test(e)) { negated = !negated; e = e.replace(/^not\s+/, ''); }
    const m = /^([A-Za-z_]\w*)\s*\(\s*\)$/.exec(e);
    if (!m) throw new ParseError(no, `Expected a sensor like front_clear() or not at_goal(), got "${expr.trim()}".`);
    if (!(m[1] in COND_PY)) throw unknown(no, 'sensor', m[1], Object.keys(COND_PY));
    return (negated ? '!' : '') + COND_PY[m[1]];
  };

  const block = (indent) => {
    const out = [];
    while (pos < lines.length) {
      const ln = lines[pos];
      if (ln.indent < indent) break;
      if (ln.indent > indent) throw new ParseError(ln.no, 'Unexpected indent. Lines inside the same block must line up.');
      const t = ln.text;
      let m;
      if (t === 'pass') { pos++; continue; }
      if ((m = /^for\s+([A-Za-z_]\w*)\s+in\s+range\s*\(\s*(\d+)\s*\)\s*:$/.exec(t))) {
        const n = checkRepeat(ln.no, Number(m[2]));
        pos++;
        out.push({ t: 'repeat', n, body: body(ln, indent) });
      } else if (/^for\b/.test(t)) {
        throw new ParseError(ln.no, 'Loops look like: for _ in range(4):');
      } else if ((m = /^while\s+(.+):$/.exec(t))) {
        if (/^(True|1)$/.test(m[1].trim())) throw new ParseError(ln.no, 'Use a sensor to end the loop, e.g. while not at_goal():');
        const c = condOf(ln.no, m[1]);
        pos++;
        out.push({ t: 'until', cond: neg(c), body: body(ln, indent) });
      } else if ((m = /^if\s+(.+):$/.exec(t))) {
        out.push(ifChain(ln, indent, condOf(ln.no, m[1])));
      } else if (/^(elif|else)\b/.test(t)) {
        throw new ParseError(ln.no, `"${t.split(/[\s:]/)[0]}" needs an "if" above it at the same indent.`);
      } else if ((m = /^([A-Za-z_]\w*)\s*\(\s*(.*?)\s*\)$/.exec(t))) {
        const name = m[1];
        if (!(name in CMD_PY)) throw unknown(ln.no, 'command', name, Object.keys(CMD_PY));
        const kind = CMD_PY[name];
        if (kind === 'fwd') {
          const n = m[2] === '' ? 1 : /^\d+$/.test(m[2]) ? Number(m[2]) : NaN;
          out.push({ t: 'fwd', n: checkFwd(ln.no, n) });
        } else {
          if (m[2] !== '') throw new ParseError(ln.no, `${name}() takes no arguments.`);
          out.push({ t: kind });
        }
        pos++;
      } else {
        throw new ParseError(ln.no, `I did not understand "${t}". Commands look like forward(3) or turn_left().`);
      }
    }
    return out;
  };

  const body = (header, indent) => {
    const next = lines[pos];
    if (!next || next.indent <= indent) throw new ParseError(header.no, 'Expected an indented block after this line (indent it by 4 spaces).');
    return block(next.indent);
  };

  const ifChain = (ln, indent, cond) => {
    pos++;
    const then = body(ln, indent);
    let els = [];
    const nx = lines[pos];
    if (nx && nx.indent === indent) {
      let m;
      if (nx.text === 'else:') {
        pos++;
        els = body(nx, indent);
      } else if ((m = /^elif\s+(.+):$/.exec(nx.text))) {
        els = [ifChain(nx, indent, condOf(nx.no, m[1]))];
      }
    }
    return { t: 'if', cond, then, else: els };
  };

  const program = block(0);
  if (pos < lines.length) throw new ParseError(lines[pos].no, 'Unexpected indent at the start of the program.');
  return program;
}

// ---------------------------------------------------------------- C
function tokenize(code) {
  const src = code.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');
  const toks = [];
  const re = /\s*(?:(\d+)|([A-Za-z_]\w*)|(\+\+|\+=|&&|\|\||[(){};!<=,+-]))/gy;
  let line = 1;
  let i = 0;
  while (i < src.length) {
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) {
      if (/^\s*$/.test(src.slice(i))) break;
      const lead = src.slice(i).match(/^\s*/)[0];
      line += (lead.match(/\n/g) || []).length;
      throw new ParseError(line, `Unexpected character "${src.slice(i + lead.length, i + lead.length + 1)}".`);
    }
    line += (m[0].match(/\n/g) || []).length;
    toks.push(m[1] !== undefined ? { k: 'num', v: Number(m[1]), line } : m[2] !== undefined ? { k: 'id', v: m[2], line } : { k: 'sym', v: m[3], line });
    i = re.lastIndex;
  }
  return toks;
}

function parseC(code) {
  let toks = tokenize(code);
  // use the body of mission() when the full Arduino boilerplate is present
  const mi = toks.findIndex((t, i) => t.k === 'id' && t.v === 'mission' && toks[i - 1]?.v === 'void' && toks[i + 1]?.v === '(');
  if (mi >= 0) {
    let j = mi + 2;
    if (toks[j]?.v === 'void') j++;
    if (toks[j]?.v !== ')' || toks[j + 1]?.v !== '{') throw new ParseError(toks[mi].line, 'Write it as: void mission() { ... }');
    let depth = 0;
    const start = j + 2;
    let end = -1;
    for (let k = j + 2; k < toks.length; k++) {
      if (toks[k].v === '{') depth++;
      else if (toks[k].v === '}') { if (depth === 0) { end = k; break; } depth--; }
    }
    if (end < 0) throw new ParseError(toks[j + 1].line, 'Missing closing brace } for mission().');
    toks = toks.slice(start, end);
  }
  let p = 0;
  const last = () => toks[toks.length - 1]?.line ?? 1;
  const peek = () => toks[p];
  const line = () => (peek() ? peek().line : last());
  const expect = (v, why) => {
    const t = toks[p];
    if (!t || t.v !== v) throw new ParseError(t ? t.line : last(), `Expected "${v}"${why ? ' ' + why : ''}.`);
    p++;
    return t;
  };
  const num = () => {
    const t = toks[p];
    if (!t || t.k !== 'num') throw new ParseError(line(), 'Expected a number.');
    p++;
    return t.v;
  };

  const cond = () => {
    let negated = false;
    while (peek()?.v === '!') { negated = !negated; p++; }
    if (peek()?.v === '(') {
      p++;
      const inner = cond();
      expect(')');
      return negated ? neg(inner) : inner;
    }
    const t = peek();
    if (!t || t.k !== 'id') throw new ParseError(line(), 'Expected a sensor like frontClear() or !atGoal().');
    if (!(t.v in COND_C)) throw unknown(t.line, 'sensor', t.v, Object.keys(COND_C));
    p++;
    expect('(');
    expect(')');
    return (negated ? '!' : '') + COND_C[t.v];
  };

  const braceBody = () => {
    expect('{', 'to start the block');
    const stmts = [];
    while (peek() && peek().v !== '}') stmts.push(...statement());
    expect('}', 'to close the block');
    return stmts;
  };

  const statement = () => {
    const t = peek();
    if (t.v === ';') { p++; return []; }
    if (t.k !== 'id') throw new ParseError(t.line, `I did not understand "${t.v}".`);
    if (t.v === 'for') {
      p++;
      expect('(');
      expect('int');
      const v = peek();
      if (!v || v.k !== 'id') throw new ParseError(line(), 'Expected a loop variable name, e.g. i.');
      p++;
      expect('=');
      const startNum = num();
      if (startNum !== 0) throw new ParseError(t.line, 'Loops start at 0: for (int i = 0; i < 4; i++)');
      expect(';');
      if (peek()?.v !== v.v) throw new ParseError(line(), `Expected "${v.v}" in the loop condition.`);
      p++;
      expect('<');
      const n = checkRepeat(t.line, num());
      expect(';');
      if (peek()?.v === '++') { p++; if (peek()?.v !== v.v) throw new ParseError(line(), `Expected "${v.v}++".`); p++; }
      else if (peek()?.v === v.v) {
        p++;
        if (peek()?.v === '++') p++;
        else if (peek()?.v === '+=') { p++; if (num() !== 1) throw new ParseError(t.line, 'Count up by 1.'); }
        else throw new ParseError(line(), `Expected "${v.v}++".`);
      } else throw new ParseError(line(), `Expected "${v.v}++".`);
      expect(')');
      return [{ t: 'repeat', n, body: braceBody() }];
    }
    if (t.v === 'while') {
      p++;
      expect('(');
      if (peek()?.v === 'true' || peek()?.v === '1') throw new ParseError(t.line, 'Use a sensor to end the loop, e.g. while (!atGoal()) { ... }');
      const c = cond();
      expect(')');
      return [{ t: 'until', cond: neg(c), body: braceBody() }];
    }
    if (t.v === 'if') return [ifNode()];
    if (t.v === 'else') throw new ParseError(t.line, '"else" needs an "if" before it.');
    // command call
    p++;
    const kind = CMD_C[t.v];
    if (!kind) throw unknown(t.line, 'command', t.v, Object.keys(CMD_C));
    expect('(');
    let n = 1;
    if (peek()?.k === 'num') n = num();
    else if (kind !== 'fwd' && peek()?.v !== ')') throw new ParseError(t.line, `${t.v}() takes no arguments.`);
    expect(')');
    expect(';', `after ${t.v}()`);
    if (kind === 'fwd') return [{ t: 'fwd', n: checkFwd(t.line, n) }];
    if (n !== 1) throw new ParseError(t.line, `${t.v}() takes no arguments.`);
    return [{ t: kind }];
  };

  const ifNode = () => {
    expect('if');
    expect('(');
    const c = cond();
    expect(')');
    const then = braceBody();
    let els = [];
    if (peek()?.v === 'else') {
      p++;
      els = peek()?.v === 'if' ? [ifNode()] : braceBody();
    }
    return { t: 'if', cond: c, then, else: els };
  };

  const program = [];
  while (peek()) {
    if (peek().v === '}') throw new ParseError(peek().line, 'Extra closing brace }.');
    program.push(...statement());
  }
  return program;
}

export function parseProgram(lang, code) {
  if (typeof code !== 'string') return { error: { line: 1, message: 'No code.' } };
  if (code.length > MAX_CODE) return { error: { line: 1, message: `Code is too long (max ${MAX_CODE} characters).` } };
  try {
    const program = lang === 'python' ? parsePython(code) : lang === 'c' ? parseC(code) : null;
    if (!program) return { error: { line: 1, message: 'Unknown language.' } };
    return { program };
  } catch (e) {
    if (e instanceof ParseError) return { error: { line: e.line, message: e.message } };
    return { error: { line: 1, message: 'Could not read that code.' } };
  }
}
