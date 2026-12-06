// Deterministic arena simulator. Runs identically in the browser (animation) and on the
// server (score verification), so a leaderboard entry is a program, never a claimed time.
//
// Grid world, robot faces N/E/S/W. Costs are integers in tenths of a second.
//
// Map legend (ASCII):
//   #  wall          .  floor            *  finish pad (end the run on it)
//   > < ^ v  robot start and facing
//   r b y g  item on the floor   R B Y G  bin (an item only goes into the bin of its colour)
//   c  pushable crate            x  crate target
//   o  build spot (an item must be put down on it)

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
export const COST = { fwd: 10, turboFwd: 7, push: 3, turn: 5, pick: 10, drop: 10, bump: 5, cond: 1 };
export const CONDS = ['frontClear', 'itemAhead', 'binAhead', 'holding', 'atGoal', 'binMatches', 'crateAhead', 'slotAhead'];
export const NODE_TYPES = ['fwd', 'left', 'right', 'pick', 'drop', 'repeat', 'until', 'if'];
export const LIMITS = { blocks: 150, depth: 6, repeat: 30, fwd: 9, budget: 9000, actions: 1800 };

// Vehicle parts. Each one costs a little score, so a lean vehicle is a real strategy.
export const PARTS = {
  gripper: { cost: 5, label: 'Gripper', what: 'Lets the robot pick up and put down items.' },
  plow: { cost: 8, label: 'Plow', what: 'A front blade that pushes crates when you drive into them.' },
  sensor: { cost: 10, label: 'Sensor', what: 'Reads the world so you can use "if" and "repeat until" blocks.' },
  turbo: { cost: 20, label: 'Turbo wheels', what: 'Each cell costs 0.7 s instead of 1.0 s. Pays off on long routes.' },
};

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
  const crates = [];
  const targets = [];
  const slots = [];
  let start = { x: 0, y: 0, d: 1 };
  rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '#') walls.add(x + ',' + y);
      else if (ch === '*') goals.push({ x, y });
      else if (ch === 'c') crates.push({ x, y });
      else if (ch === 'x') targets.push({ x, y });
      else if (ch === 'o') slots.push({ x, y });
      else if (ch in DIR_CHARS) start = { x, y, d: DIR_CHARS[ch] };
      else if (ch in COLORS) items.push({ x, y, color: COLORS[ch] });
      else if (ch !== '.' && ch === ch.toUpperCase() && COLORS[ch.toLowerCase()]) {
        bins.push({ x, y, color: COLORS[ch.toLowerCase()] });
      }
    }
  });
  return { id: level.id, w, h, walls, goals, bins, items, crates, targets, slots, start };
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

const usesNode = (nodes, pred) =>
  (nodes || []).some((n) => pred(n) || usesNode(n.body, pred) || usesNode(n.then, pred) || usesNode(n.else, pred));

export const usesConditions = (program) => usesNode(program, (n) => n.t === 'if' || n.t === 'until');
export const usesGripper = (program) => usesNode(program, (n) => n.t === 'pick' || n.t === 'drop');

export const normalizeVehicle = (v) => ({ gripper: !!v?.gripper, plow: !!v?.plow, sensor: !!v?.sensor, turbo: !!v?.turbo });
export const partsCost = (v) => Object.keys(PARTS).reduce((s, k) => s + (v && v[k] ? PARTS[k].cost : 0), 0);

// The parts a level cannot be finished without.
export function neededParts(level) {
  const L = parseLevel(level);
  return { gripper: L.items.length > 0, plow: L.crates.length > 0 };
}

// Smallest vehicle that can run `program` on `level` (used for reference runs).
export function minimalVehicle(level, program) {
  const n = neededParts(level);
  return { gripper: n.gripper, plow: n.plow, sensor: usesConditions(program), turbo: false };
}

// Returns an error string, or null when the program is acceptable.
export function validateProgram(program, vehicle) {
  if (!Array.isArray(program)) return 'Program must be a list of blocks.';
  if (countBlocks(program) > LIMITS.blocks) return `Too many blocks (max ${LIMITS.blocks}).`;
  if (vehicle && !vehicle.sensor && usesConditions(program)) return 'Add the Sensor to your vehicle to use "if" and "repeat until" blocks.';
  if (vehicle && !vehicle.gripper && usesGripper(program)) return 'Add the Gripper to your vehicle to pick up and put down items.';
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

export function simulate(level, program, vehicleIn) {
  const L = parseLevel(level);
  const V = normalizeVehicle(vehicleIn || minimalVehicle(level, program));
  const st = {
    x: L.start.x,
    y: L.start.y,
    d: L.start.d,
    held: -1,
    t: 0,
    items: L.items.map((i) => ({ ...i, state: 0 })), // 0 floor, 1 held, 2 delivered
    crates: L.crates.map((c) => ({ ...c })),
  };
  const steps = [];
  const snap = (ev) =>
    steps.push({
      x: st.x, y: st.y, d: st.d, held: st.held, t: st.t, ev,
      items: st.items.map((i) => [i.x, i.y, i.state]),
      crates: st.crates.map((c) => [c.x, c.y]),
    });
  snap('start');

  let budget = LIMITS.budget;
  let actions = 0;
  let stop = null;

  const binColors = new Set(L.bins.map((b) => b.color));
  const binAt = (x, y) => L.bins.find((b) => b.x === x && b.y === y);
  const itemAt = (x, y) => st.items.findIndex((i) => i.state === 0 && i.x === x && i.y === y);
  const crateAt = (x, y) => st.crates.findIndex((c) => c.x === x && c.y === y);
  const slotAt = (x, y) => L.slots.some((s) => s.x === x && s.y === y);
  const front = () => [st.x + DIRS[st.d][0], st.y + DIRS[st.d][1]];
  const blocked = (x, y) =>
    x < 0 || y < 0 || x >= L.w || y >= L.h || L.walls.has(x + ',' + y) || !!binAt(x, y) || itemAt(x, y) >= 0 || crateAt(x, y) >= 0;
  const onGoal = () => L.goals.some((g) => g.x === st.x && g.y === st.y);

  const solved = () => {
    for (const t of L.targets) if (crateAt(t.x, t.y) < 0) return false;
    for (const s of L.slots) if (itemAt(s.x, s.y) < 0) return false;
    for (const i of st.items) if (binColors.has(i.color) && i.state !== 2) return false;
    if (L.goals.length > 0 && !onGoal()) return false;
    return L.targets.length + L.slots.length + L.goals.length + L.bins.length > 0;
  };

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
    else if (c === 'crateAhead') v = crateAt(fx, fy) >= 0;
    else if (c === 'slotAhead') v = slotAt(fx, fy) && itemAt(fx, fy) < 0;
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

  const stepForward = () => {
    const [fx, fy] = front();
    const ci = crateAt(fx, fy);
    const cell = V.turbo ? COST.turboFwd : COST.fwd;
    if (ci >= 0) {
      const bx = fx + DIRS[st.d][0];
      const by = fy + DIRS[st.d][1];
      if (!V.plow || blocked(bx, by)) { st.t += COST.bump; after('bump'); return false; }
      st.crates[ci].x = bx; st.crates[ci].y = by;
      st.x = fx; st.y = fy; st.t += cell + COST.push; after('push');
      return true;
    }
    if (blocked(fx, fy)) { st.t += COST.bump; after('bump'); return false; }
    st.x = fx; st.y = fy; st.t += cell; after('move');
    return true;
  };

  const run = (nodes) => {
    for (const n of nodes || []) {
      if (stop) return;
      if (--budget < 0) { stop = 'budget'; return; }
      switch (n.t) {
        case 'fwd':
          for (let i = 0; i < n.n && !stop; i++) if (!stepForward()) break;
          break;
        case 'left': st.d = (st.d + 3) % 4; st.t += COST.turn; after('turn'); break;
        case 'right': st.d = (st.d + 1) % 4; st.t += COST.turn; after('turn'); break;
        case 'pick': {
          if (!V.gripper) { stop = 'noGripper'; break; }
          const [fx, fy] = front();
          const idx = itemAt(fx, fy);
          if (st.held >= 0 || idx < 0) { st.t += COST.bump; after('bump'); break; }
          st.items[idx].state = 1; st.held = idx; st.t += COST.pick; after('pick');
          break;
        }
        case 'drop': {
          if (!V.gripper) { stop = 'noGripper'; break; }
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
  const blocks = countBlocks(program);
  const parts = partsCost(V);
  return {
    solved: ok,
    reason: ok ? 'solved' : stop || 'unfinished',
    time: st.t, // tenths of a second
    blocks,
    parts,
    // Lower is better: run time + BLOCK_WEIGHT per block + the cost of the parts fitted.
    // A loop beats copy-pasted moves, and a lean vehicle beats a loaded one.
    score: scoreOf(st.t, blocks, parts),
    steps,
  };
}

export const BLOCK_WEIGHT = 6; // tenths of a second charged per block
export const totalOf = (r) => r.time + BLOCK_WEIGHT * r.blocks + (r.parts || 0);
// total * 1e6 + blocks * 1e3 + parts: ranks by total, then fewer blocks, then cheaper parts.
export const scoreOf = (timeTenths, blocks, parts = 0) => (timeTenths + BLOCK_WEIGHT * blocks + parts) * 1e6 + blocks * 1e3 + parts;
export const decodeScore = (score) => {
  const parts = score % 1000;
  const blocks = Math.floor(score / 1000) % 1000;
  const total = Math.floor(score / 1e6);
  return { blocks, parts, time: total - BLOCK_WEIGHT * blocks - parts };
};

export const formatTime = (tenths) => (tenths / 10).toFixed(1) + ' s';
