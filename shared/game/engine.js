// Deterministic arena simulator. Runs identically in the browser (animation) and on the
// server (score verification), so a leaderboard entry is a program, never a claimed time.
//
// Grid world, robot faces N/E/S/W. Costs are integers in tenths of a second.

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
export const COST = { fwd: 10, turn: 5, pick: 10, drop: 10, bump: 5, cond: 1 };
export const CONDS = ['frontClear', 'itemAhead', 'binAhead', 'holding', 'atGoal', 'binMatches'];
export const NODE_TYPES = ['fwd', 'left', 'right', 'pick', 'drop', 'repeat', 'until', 'if'];
export const LIMITS = { blocks: 80, depth: 6, repeat: 30, fwd: 9, budget: 4000, actions: 700 };

const COLORS = { r: 'red', b: 'blue', y: 'yellow', g: 'green' };
const DIR_CHARS = { '^': 0, '>': 1, v: 2, '<': 3 };

export function parseLevel(level) {
  const rows = level.map;
  const h = rows.length;
  const w = rows[0].length;
  const walls = new Set();
  const goals = [];
  const bins = [];
  const items = [];
  let start = { x: 0, y: 0, d: 1 };
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '#') walls.add(x + ',' + y);
      else if (ch === '*') goals.push({ x, y });
      else if (ch in DIR_CHARS) start = { x, y, d: DIR_CHARS[ch] };
      else if (ch in COLORS) items.push({ x, y, color: COLORS[ch] });
      else if (ch !== '.' && ch === ch.toUpperCase() && COLORS[ch.toLowerCase()]) {
        bins.push({ x, y, color: COLORS[ch.toLowerCase()] });
      }
    }
  });
  return { id: level.id, w, h, walls, goals, bins, items, start, goal: level.goal || (items.length ? 'deliver' : 'reach') };
}

export function countBlocks(nodes) {
  let n = 0;
  for (const node of nodes || []) {
    n += 1;
    if (node.body) n += countBlocks(node.body);
    if (node.then) n += countBlocks(node.then);
    if (node.else) n += countBlocks(node.else);
  }
  return n;
}

// Returns an error string, or null when the program is acceptable.
export function validateProgram(program) {
  if (!Array.isArray(program)) return 'Program must be a list of blocks.';
  if (countBlocks(program) > LIMITS.blocks) return `Too many blocks (max ${LIMITS.blocks}).`;
  const walk = (nodes, depth) => {
    if (!Array.isArray(nodes)) return 'Bad block list.';
    if (depth > LIMITS.depth) return 'Blocks are nested too deeply.';
    for (const n of nodes) {
      if (!n || typeof n !== 'object' || !NODE_TYPES.includes(n.t)) return 'Unknown block.';
      if (n.t === 'fwd' && !(Number.isInteger(n.n) && n.n >= 1 && n.n <= LIMITS.fwd)) return 'Bad move distance.';
      if (n.t === 'repeat') {
        if (!(Number.isInteger(n.n) && n.n >= 1 && n.n <= LIMITS.repeat)) return 'Bad repeat count.';
        const e = walk(n.body || [], depth + 1);
        if (e) return e;
      }
      if (n.t === 'until' || n.t === 'if') {
        const c = String(n.cond || '').replace(/^!/, '');
        if (!CONDS.includes(c)) return 'Unknown condition.';
        if (n.t === 'until') {
          const e = walk(n.body || [], depth + 1);
          if (e) return e;
        } else {
          const e = walk(n.then || [], depth + 1) || walk(n.else || [], depth + 1);
          if (e) return e;
        }
      }
    }
    return null;
  };
  return walk(program, 1);
}

export function simulate(level, program) {
  const L = parseLevel(level);
  const st = {
    x: L.start.x,
    y: L.start.y,
    d: L.start.d,
    held: -1,
    t: 0,
    items: L.items.map((i) => ({ ...i, state: 0 })), // 0 floor, 1 held, 2 delivered
  };
  const steps = [];
  const snap = (ev) =>
    steps.push({ x: st.x, y: st.y, d: st.d, held: st.held, t: st.t, ev, items: st.items.map((i) => [i.x, i.y, i.state]) });
  snap('start');

  let budget = LIMITS.budget;
  let actions = 0;
  let stop = null;

  const binAt = (x, y) => L.bins.find((b) => b.x === x && b.y === y);
  const itemAt = (x, y) => st.items.findIndex((i) => i.state === 0 && i.x === x && i.y === y);
  const front = () => [st.x + DIRS[st.d][0], st.y + DIRS[st.d][1]];
  const blocked = (x, y) =>
    x < 0 || y < 0 || x >= L.w || y >= L.h || L.walls.has(x + ',' + y) || !!binAt(x, y) || itemAt(x, y) >= 0;
  const onGoal = () => L.goals.some((g) => g.x === st.x && g.y === st.y);

  const solved = () =>
    L.goal === 'reach' ? onGoal() : st.items.length > 0 && st.items.every((i) => i.state === 2);

  const evalCond = (raw) => {
    const neg = raw.startsWith('!');
    const c = neg ? raw.slice(1) : raw;
    const [fx, fy] = front();
    let v = false;
    if (c === 'frontClear') v = !blocked(fx, fy);
    else if (c === 'itemAhead') v = itemAt(fx, fy) >= 0;
    else if (c === 'binAhead') v = !!binAt(fx, fy);
    else if (c === 'holding') v = st.held >= 0;
    else if (c === 'atGoal') v = onGoal();
    else if (c === 'binMatches') {
      const b = binAt(fx, fy);
      v = st.held >= 0 && !!b && b.color === st.items[st.held].color;
    }
    return neg ? !v : v;
  };

  const after = (ev) => {
    actions++;
    snap(ev);
    if (solved()) stop = 'solved';
    else if (actions > LIMITS.actions) stop = 'tooLong';
  };

  const run = (nodes) => {
    for (const n of nodes || []) {
      if (stop) return;
      if (--budget < 0) { stop = 'budget'; return; }
      switch (n.t) {
        case 'fwd':
          for (let i = 0; i < n.n && !stop; i++) {
            const [fx, fy] = front();
            if (blocked(fx, fy)) { st.t += COST.bump; after('bump'); break; }
            st.x = fx; st.y = fy; st.t += COST.fwd; after('move');
          }
          break;
        case 'left': st.d = (st.d + 3) % 4; st.t += COST.turn; after('turn'); break;
        case 'right': st.d = (st.d + 1) % 4; st.t += COST.turn; after('turn'); break;
        case 'pick': {
          const [fx, fy] = front();
          const idx = itemAt(fx, fy);
          if (st.held >= 0 || idx < 0) { st.t += COST.bump; after('bump'); break; }
          st.items[idx].state = 1; st.held = idx; st.t += COST.pick; after('pick');
          break;
        }
        case 'drop': {
          const [fx, fy] = front();
          if (st.held < 0) { st.t += COST.bump; after('bump'); break; }
          const it = st.items[st.held];
          const b = binAt(fx, fy);
          if (b) {
            if (b.color !== it.color) { st.t += COST.bump; after('bump'); break; }
            it.state = 2; it.x = b.x; it.y = b.y; st.held = -1; st.t += COST.drop; after('deliver');
            break;
          }
          if (blocked(fx, fy)) { st.t += COST.bump; after('bump'); break; }
          it.state = 0; it.x = fx; it.y = fy; st.held = -1; st.t += COST.drop; after('place');
          break;
        }
        case 'repeat':
          for (let i = 0; i < n.n && !stop; i++) run(n.body);
          break;
        case 'until':
          while (!stop) {
            if (--budget < 0) { stop = 'budget'; break; }
            st.t += COST.cond;
            if (evalCond(n.cond)) break;
            run(n.body);
          }
          break;
        case 'if':
          st.t += COST.cond;
          run(evalCond(n.cond) ? n.then : n.else);
          break;
        default:
          stop = 'invalid';
      }
    }
  };

  run(program);
  const ok = stop === 'solved';
  return {
    solved: ok,
    reason: ok ? 'solved' : stop || 'unfinished',
    time: st.t, // tenths of a second
    blocks: countBlocks(program),
    // Lower is better. Time dominates; fewer blocks breaks ties.
    score: st.t * 100 + countBlocks(program),
    steps,
  };
}

export const formatTime = (tenths) => (tenths / 10).toFixed(1) + ' s';
