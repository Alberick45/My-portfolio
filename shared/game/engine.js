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

import { wiringReport, cleanWiring } from './wiring.js';

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
export const COST = { fwd: 10, turboFwd: 7, push: 3, turn: 5, pick: 10, drop: 10, bump: 5, cond: 1 };
export const CONDS = ['frontClear', 'itemAhead', 'binAhead', 'holding', 'atGoal', 'binMatches', 'crateAhead', 'slotAhead'];
export const NODE_TYPES = ['fwd', 'left', 'right', 'pick', 'drop', 'repeat', 'until', 'if'];
export const LIMITS = { blocks: 150, depth: 6, repeat: 30, fwd: 9, budget: 9000, actions: 1800 };

// Vehicle parts. Each one costs a little score, so a lean vehicle is a real strategy.
export const PARTS = {
  gripper: { cost: 5, label: 'Gripper', what: 'Lets the robot pick up and put down items.' },
  plow: { cost: 8, label: 'Plow', what: 'A front blade that pushes crates when you drive into them.' },
  ir: { cost: 4, label: 'IR obstacle sensor', what: 'Infrared sensor that says whether something is right in front. Cheap, but it only answers "is the path clear?".' },
  ultrasonic: { cost: 10, label: 'Ultrasonic sensor (HC-SR04)', what: 'Measures distance with sound, so it sees any object ahead: walls, crates, items and bins.' },
  line: { cost: 6, label: 'Line sensor', what: 'Looks down at the floor markings, so it can tell the finish pad and build spots.' },
  color: { cost: 12, label: 'Colour sensor (TCS3200)', what: 'Reads the colour of what is in front, so it can spot items and match them to bins.' },
  turbo: { cost: 20, label: 'Turbo wheels', what: 'Each cell costs 0.7 s instead of 1.0 s. Pays off on long routes.' },
};

// ---- The drivetrain: motor, motor driver and battery ----------------------------------------------
// Everything here is a fixed table, so the browser and the server always agree.
// Times are in tenths of a second, mass in grams, battery in "units" (a made-up but consistent charge).
// The defaults (TT motor, L298N driver, 4xAA pack) reproduce the original game exactly.
export const BODY_MASS = 200;
export const ITEM_MASS = 25; // a carried item
export const PART_MASS = { gripper: 45, plow: 70, ir: 4, ultrasonic: 9, line: 5, color: 8, turbo: 30 };

export const MOTORS = {
  tt: { label: 'TT gear motor', cost: 0, mass: 80, cell: 10, turn: 5, cap: 700, step: 40, energy: 8, what: 'The classic yellow hobby motor. Strong and steady, 1.0 s per cell, moves up to 700 g at full speed.' },
  n20: { label: 'N20 micro motor', cost: 8, mass: 30, cell: 8, turn: 5, cap: 380, step: 15, energy: 5, what: 'Tiny and fast: 0.8 s per cell and sips power. But it is weak, so it slows down once the vehicle passes 380 g.' },
  stepper: { label: 'Stepper motor', cost: 6, mass: 140, cell: 12, turn: 2, cap: 900, step: 40, energy: 14, what: 'Precise and very strong (900 g), turns on the spot in 0.2 s. Slow at 1.2 s per cell, heavy, and it drinks battery.' },
};
export const DRIVERS = {
  l298n: { label: 'L298N driver', cost: 0, mass: 30, energyPct: 125, capPct: 100, what: 'The big red board. Handles any motor here, but wastes 25% of the power as heat and is heavy.' },
  l293d: { label: 'L293D driver', cost: 3, mass: 8, energyPct: 110, capPct: 70, what: 'Tiny and light, but can only push 70% of the motor\'s load before slowing it.' },
  tb6612: { label: 'TB6612FNG driver', cost: 5, mass: 5, energyPct: 100, capPct: 100, what: 'Modern and efficient: no wasted power, almost no weight, full motor strength.' },
};
export const BATTERIES = {
  aa: { label: '4 x AA pack', cost: 0, mass: 110, cap: 6000, what: 'Cheap and reliable, a bit heavy.' },
  lipo: { label: '2S LiPo battery', cost: 8, mass: 45, cap: 9000, what: 'Light with lots of charge, but costs more.' },
  nine: { label: '9V block', cost: 2, mass: 50, cap: 2500, what: 'Light and cheap, but runs flat on long courses.' },
};
export const DRIVE_DEFAULTS = { motor: 'tt', driver: 'l298n', battery: 'aa' };

const pick = (table, key, fallback) => (Object.prototype.hasOwnProperty.call(table, key) ? key : fallback);

// Mass, motor limit and speed for a (normalized) vehicle, empty or carrying an item.
export function vehicleStats(V, carrying = false) {
  const m = MOTORS[pick(MOTORS, V?.motor, 'tt')];
  const d = DRIVERS[pick(DRIVERS, V?.driver, 'l298n')];
  const b = BATTERIES[pick(BATTERIES, V?.battery, 'aa')];
  let mass = BODY_MASS + m.mass + d.mass + b.mass + (carrying ? ITEM_MASS : 0);
  for (const k of Object.keys(PART_MASS)) if (V && V[k]) mass += PART_MASS[k];
  const capacity = Math.floor((m.cap * d.capPct) / 100);
  const over = Math.max(0, mass - capacity);
  const slow = over > 0 ? Math.ceil(over / m.step) : 0; // extra tenths per cell when overloaded
  const baseCell = m.cell - (V && V.turbo ? 3 : 0);
  return { mass, capacity, over, slow, baseCell, cell: baseCell + slow, turn: m.turn, energy: m.energy, energyPct: d.energyPct, battery: b.cap };
}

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

// Which parts can answer each condition. Any one of the listed parts is enough.
export const COND_NEEDS = {
  frontClear: ['ir', 'ultrasonic'],
  itemAhead: ['ultrasonic', 'color'],
  binAhead: ['ultrasonic', 'color'],
  crateAhead: ['ultrasonic'],
  binMatches: ['color'],
  atGoal: ['line'],
  slotAhead: ['line'],
  holding: ['gripper'], // the gripper's own contact switch
};

const baseCond = (c) => String(c || '').replace(/^!/, '');
export const condSupported = (V, cond) => (COND_NEEDS[baseCond(cond)] || []).some((k) => V && V[k]);
export const cheapestFor = (cond) => [...(COND_NEEDS[baseCond(cond)] || [])].sort((a, b) => PARTS[a].cost - PARTS[b].cost)[0] || null;

const condsIn = (nodes, out = []) => {
  for (const n of nodes || []) {
    if ((n.t === 'if' || n.t === 'until') && n.cond) out.push(baseCond(n.cond));
    condsIn(n.body, out); condsIn(n.then, out); condsIn(n.else, out);
  }
  return out;
};

export const normalizeVehicle = (v) => {
  const legacy = !!v?.sensor; // older clients had one "sensor" that read everything
  return {
    gripper: !!v?.gripper, plow: !!v?.plow, ir: !!v?.ir || legacy, ultrasonic: !!v?.ultrasonic || legacy, line: !!v?.line || legacy, color: !!v?.color || legacy, turbo: !!v?.turbo,
    wired: !!v?.wired, wiring: cleanWiring(v?.wiring),
    motor: pick(MOTORS, v?.motor, DRIVE_DEFAULTS.motor), driver: pick(DRIVERS, v?.driver, DRIVE_DEFAULTS.driver), battery: pick(BATTERIES, v?.battery, DRIVE_DEFAULTS.battery),
  };
};
export const partsCost = (v) =>
  Object.keys(PARTS).reduce((s, k) => s + (v && v[k] ? PARTS[k].cost : 0), 0) +
  MOTORS[pick(MOTORS, v?.motor, 'tt')].cost + DRIVERS[pick(DRIVERS, v?.driver, 'l298n')].cost + BATTERIES[pick(BATTERIES, v?.battery, 'aa')].cost;

// The parts a level cannot be finished without.
export function neededParts(level) {
  const L = parseLevel(level);
  return { gripper: L.items.length > 0, plow: L.crates.length > 0 };
}

// Smallest vehicle that can run `program` on `level` (used for reference runs).
export function minimalVehicle(level, program) {
  const n = neededParts(level);
  const V = { gripper: n.gripper, plow: n.plow, ir: false, ultrasonic: false, line: false, color: false, turbo: false, ...DRIVE_DEFAULTS };
  for (const c of condsIn(program)) if (!condSupported(V, c)) V[cheapestFor(c)] = true;
  return V;
}

// Returns an error string, or null when the program is acceptable.
export function validateProgram(program, vehicle) {
  if (!Array.isArray(program)) return 'Program must be a list of blocks.';
  if (countBlocks(program) > LIMITS.blocks) return `Too many blocks (max ${LIMITS.blocks}).`;
  if (vehicle) {
    for (const c of condsIn(program)) {
      if (!condSupported(vehicle, c)) return `Nothing on your vehicle can read "${c}". Fit one of: ${COND_NEEDS[c].map((k) => PARTS[k].label).join(' or ')}.`;
    }
  }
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
  const empty = vehicleStats(V, false);
  // Hand-wire mode: a part with a wiring fault is dead weight; bad drive wiring means the motors never turn.
  const W = V.wired ? wiringReport(V) : null;
  const live = W ? { ...V, ...Object.fromEntries(['ir', 'ultrasonic', 'line', 'color', 'gripper'].filter((k) => V[k] && W[k] && !W[k].ok).map((k) => [k, false])) } : V;
  let wireFault = null; // { part, label, problems } when something stopped the run because of wiring
  const faultFor = (part) => (W && W[part] && !W[part].ok ? { part, label: W[part].label, problems: W[part].problems } : null);
  let slowedMoves = 0; // moves that took longer because the vehicle is overloaded
  const st = {
    x: L.start.x,
    y: L.start.y,
    d: L.start.d,
    held: -1,
    t: 0,
    e: 0, // battery units used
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
  let faultCond = null; // the condition the robot could not read (when a sensor is missing)
  let missing = null; // a part the program needed but the vehicle does not have
  let plowBumps = 0; // times the robot drove into a crate without a Plow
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
    // Energy: a move costs more the heavier the vehicle is; the driver wastes some of it as heat.
    let raw = 0;
    if (ev === 'move' || ev === 'push') {
      const S = vehicleStats(V, st.held >= 0);
      raw = S.energy + Math.floor(S.mass / 100) + (ev === 'push' ? 5 : 0);
    } else if (ev === 'turn') raw = 3;
    else if (ev === 'pick' || ev === 'place' || ev === 'deliver') raw = 4;
    else if (ev === 'bump') raw = 1;
    st.e += Math.ceil((raw * empty.energyPct) / 100);
    snap(ev);
    if (st.e > empty.battery) stop = 'noPower';
    else if (solved()) stop = 'solved';
    else if (actions > LIMITS.actions) stop = 'tooLong';
  };

  const stepForward = () => {
    const [fx, fy] = front();
    const ci = crateAt(fx, fy);
    const S = vehicleStats(V, st.held >= 0);
    const cell = S.cell;
    if (S.slow > 0) slowedMoves++;
    if (ci >= 0) {
      const bx = fx + DIRS[st.d][0];
      const by = fy + DIRS[st.d][1];
      if (!V.plow || blocked(bx, by)) { if (!V.plow) plowBumps++; st.t += COST.bump; after('bump'); return false; }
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
        case 'left': st.d = (st.d + 3) % 4; st.t += empty.turn; after('turn'); break;
        case 'right': st.d = (st.d + 1) % 4; st.t += empty.turn; after('turn'); break;
        case 'pick': {
          if (!live.gripper) {
            wireFault = V.gripper ? faultFor('gripper') : null;
            stop = wireFault ? 'miswired' : 'noGripper';
            missing = wireFault ? null : 'gripper';
            break;
          }
          const [fx, fy] = front();
          const idx = itemAt(fx, fy);
          if (st.held >= 0 || idx < 0) { st.t += COST.bump; after('bump'); break; }
          st.items[idx].state = 1; st.held = idx; st.t += COST.pick; after('pick');
          break;
        }
        case 'drop': {
          if (!live.gripper) {
            wireFault = V.gripper ? faultFor('gripper') : null;
            stop = wireFault ? 'miswired' : 'noGripper';
            missing = wireFault ? null : 'gripper';
            break;
          }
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
          if (!condSupported(live, n.cond)) {
            faultCond = baseCond(n.cond);
            const dead = (COND_NEEDS[faultCond] || []).find((k) => V[k] && !live[k]);
            wireFault = dead ? faultFor(dead) : null;
            stop = wireFault ? 'miswired' : 'noSensor';
            missing = wireFault ? null : cheapestFor(n.cond);
            break;
          }
          while (!stop) {
            if (--budget < 0) { stop = 'budget'; break; }
            st.t += COST.cond; st.e += 1;
            if (evalCond(n.cond)) break;
            run(n.body);
          }
          break;
        case 'if':
          if (!condSupported(live, n.cond)) {
            faultCond = baseCond(n.cond);
            const dead = (COND_NEEDS[faultCond] || []).find((k) => V[k] && !live[k]);
            wireFault = dead ? faultFor(dead) : null;
            stop = wireFault ? 'miswired' : 'noSensor';
            missing = wireFault ? null : cheapestFor(n.cond);
            break;
          }
          st.t += COST.cond; st.e += 1;
          run(evalCond(n.cond) ? n.then : n.else);
          break;
        default:
          stop = 'invalid';
      }
    }
  };

  if (W && !W.drive.ok) {
    wireFault = faultFor('drive');
    stop = 'noDrive';
  } else {
    run(program);
  }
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
    wireFault,
    energy: st.e,
    rig: { ...empty, carrying: vehicleStats(V, true), slowedMoves },
    missing,
    faultCond,
    missingOptions: faultCond ? COND_NEEDS[faultCond] : missing ? [missing] : null,
    plowBumps,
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
