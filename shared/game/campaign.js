// Campaign: 100 levels generated from a seed, so the browser and the server build the exact same
// level from an id like "c37". Every level ships with a reference solution found by a planner and
// proved by the real simulator, so a generated level can never be unsolvable.
//
// Four districts of 25 levels. Inside a district the number of jobs per level grows every 5 levels.

import { DIRS, parseLevel, simulate, minimalVehicle, countBlocks } from './engine.js';

export const DISTRICTS = [
  {
    id: 'village', name: 'Village', blurb: 'Carry water to the school and sort the rubbish.',
    stages: [
      { name: 'Water Run', tasks: ['water'] },
      { name: 'Fetch & Sort', tasks: ['water', 'sortG'] },
      { name: 'Trash Trio', tasks: ['water', 'sortG', 'sortY'] },
      { name: 'Four Bins', tasks: ['water', 'sortG', 'sortY', 'sortR'] },
      { name: 'Clean Village', tasks: ['water', 'sortG', 'sortY', 'sortR', 'return'] },
    ],
  },
  {
    id: 'yard', name: 'Building Yard', blurb: 'Push crates into place and build a wall.',
    stages: [
      { name: 'Push It', tasks: ['push'] },
      { name: 'Double Push', tasks: ['push', 'push'] },
      { name: 'Wall Builder', tasks: ['push', 'push', 'build'] },
      { name: 'Wall & Return', tasks: ['push', 'push', 'build', 'return'] },
      { name: 'Yard Master', tasks: ['push', 'push', 'push', 'build', 'return'] },
    ],
  },
  {
    id: 'town', name: 'Town', blurb: 'Several jobs at once. Plan the order.',
    stages: [
      { name: 'Market Day', tasks: ['water', 'push'] },
      { name: 'Neighbourhood', tasks: ['water', 'sortG', 'push'] },
      { name: 'Town Works', tasks: ['water', 'sortG', 'push', 'build'] },
      { name: 'Busy Streets', tasks: ['water', 'sortG', 'sortY', 'push', 'build'] },
      { name: 'Town Hall', tasks: ['water', 'sortG', 'sortY', 'push', 'push', 'build', 'return'] },
    ],
  },
  {
    id: 'city', name: 'Megacity', blurb: 'Big maps, many jobs. Loops and a lean vehicle win.',
    stages: [
      { name: 'Depot', tasks: ['water', 'sortG', 'sortY', 'push', 'push'] },
      { name: 'Harbour', tasks: ['water', 'sortG', 'sortY', 'push', 'build', 'return'] },
      { name: 'Factory', tasks: ['water', 'sortG', 'sortY', 'push', 'push', 'build', 'return'] },
      { name: 'Skyline', tasks: ['water', 'sortG', 'sortY', 'push', 'push', 'push', 'build', 'return'] },
      { name: 'Grand Finale', tasks: ['water', 'sortG', 'sortY', 'push', 'push', 'push', 'build', 'return'] },
    ],
  },
];

export const CAMPAIGN_SIZE = DISTRICTS.length * 25;

const TASK_INFO = {
  water: { color: 'blue', item: 'jerrycan', bin: 'school', itemName: 'Water cans', binName: 'School tank', verb: 'Carry the water cans to the school tank' },
  sortG: { color: 'green', item: 'bag', bin: 'bin', itemName: 'Food waste', binName: 'Compost bin', verb: 'Put the food waste in the compost bin' },
  sortY: { color: 'yellow', item: 'bottle', bin: 'bin', itemName: 'Plastic', binName: 'Plastic bin', verb: 'Put the plastic in the plastic bin' },
  sortR: { color: 'red', item: 'bottle', bin: 'bin', itemName: 'Glass', binName: 'Glass bin', verb: 'Put the glass in the glass bin' },
};
const COLOR_CHAR = { red: 'r', blue: 'b', yellow: 'y', green: 'g' };

export const campaignInfo = (seq) => {
  const i = seq - 1;
  const district = DISTRICTS[Math.floor(i / 25)];
  const stageIdx = Math.floor((i % 25) / 5);
  return { district, districtIdx: Math.floor(i / 25), stage: district.stages[stageIdx], stageIdx, n: (i % 5) + 1, seq };
};

// ---- seeded randomness -------------------------------------------------------------------
const hashStr = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const mulberry = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- planner (finds the reference solution) ---------------------------------------------
const key = (x, y) => x + ',' + y;

function makeWorld(level) {
  const L = parseLevel(level);
  return { L, x: L.start.x, y: L.start.y, d: L.start.d, held: -1, items: L.items.map((i) => ({ ...i, state: 0 })), crates: L.crates.map((c) => ({ ...c })), out: [] };
}
const binAtW = (W, x, y) => W.L.bins.find((b) => b.x === x && b.y === y);
const itemAtW = (W, x, y) => W.items.findIndex((i) => i.state === 0 && i.x === x && i.y === y);
const crateAtW = (W, x, y) => W.crates.findIndex((c) => c.x === x && c.y === y);
const blockedW = (W, x, y) =>
  x < 0 || y < 0 || x >= W.L.w || y >= W.L.h || W.L.walls.has(key(x, y)) || !!binAtW(W, x, y) || itemAtW(W, x, y) >= 0 || crateAtW(W, x, y) >= 0;

function applyW(W, a) {
  const fx = W.x + DIRS[W.d][0];
  const fy = W.y + DIRS[W.d][1];
  if (a === 'l') W.d = (W.d + 3) % 4;
  else if (a === 'r') W.d = (W.d + 1) % 4;
  else if (a === 'f') {
    const ci = crateAtW(W, fx, fy);
    if (ci >= 0) {
      const bx = fx + DIRS[W.d][0];
      const by = fy + DIRS[W.d][1];
      if (blockedW(W, bx, by)) return false;
      W.crates[ci].x = bx; W.crates[ci].y = by;
    } else if (blockedW(W, fx, fy)) return false;
    W.x = fx; W.y = fy;
  } else if (a === 'p') {
    const i = itemAtW(W, fx, fy);
    if (W.held >= 0 || i < 0) return false;
    W.items[i].state = 1; W.held = i;
  } else if (a === 'd') {
    if (W.held < 0) return false;
    const it = W.items[W.held];
    const b = binAtW(W, fx, fy);
    if (b) {
      if (b.color !== it.color) return false;
      it.state = 2; it.x = b.x; it.y = b.y;
    } else {
      if (blockedW(W, fx, fy)) return false;
      it.state = 0; it.x = fx; it.y = fy;
    }
    W.held = -1;
  }
  W.out.push(a);
  return true;
}

// Cheapest way (turns 5, steps 10) for the robot to reach a state where goal(x, y, d) holds.
function nav(W, goal) {
  const idx = (x, y, d) => (y * W.L.w + x) * 4 + d;
  const dist = new Map();
  const prev = new Map();
  const open = [[0, W.x, W.y, W.d]];
  dist.set(idx(W.x, W.y, W.d), 0);
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [c, x, y, d] = open.splice(bi, 1)[0];
    if (c > dist.get(idx(x, y, d))) continue;
    if (goal(x, y, d)) {
      const acts = [];
      let k = idx(x, y, d);
      while (prev.has(k)) { const [pk, a] = prev.get(k); acts.push(a); k = pk; }
      return acts.reverse();
    }
    const next = [];
    next.push(['l', x, y, (d + 3) % 4, 5], ['r', x, y, (d + 1) % 4, 5]);
    const fx = x + DIRS[d][0];
    const fy = y + DIRS[d][1];
    if (!blockedW(W, fx, fy)) next.push(['f', fx, fy, d, 10]);
    for (const [a, nx, ny, nd, cost] of next) {
      const k = idx(nx, ny, nd);
      const nc = c + cost;
      if (!dist.has(k) || nc < dist.get(k)) { dist.set(k, nc); prev.set(k, [idx(x, y, d), a]); open.push([nc, nx, ny, nd]); }
    }
  }
  return null;
}

const go = (W, goal) => {
  const acts = nav(W, goal);
  if (!acts) return false;
  for (const a of acts) if (!applyW(W, a)) return false;
  return true;
};
const faceCell = (W, tx, ty) => go(W, (x, y, d) => x + DIRS[d][0] === tx && y + DIRS[d][1] === ty);

function carry(W, itemIdx, tx, ty) {
  const it = W.items[itemIdx];
  return faceCell(W, it.x, it.y) && applyW(W, 'p') && faceCell(W, tx, ty) && applyW(W, 'd');
}

// Sokoban search for one crate: list of push directions that bring it onto (tx, ty).
function crateRoute(W, ci, tx, ty) {
  const crate = W.crates[ci];
  const others = W.crates.filter((_, i) => i !== ci);
  const solid = (x, y, cx, cy) =>
    x < 0 || y < 0 || x >= W.L.w || y >= W.L.h || W.L.walls.has(key(x, y)) || !!binAtW(W, x, y) || itemAtW(W, x, y) >= 0 ||
    others.some((o) => o.x === x && o.y === y) || (x === cx && y === cy);
  const region = (rx, ry, cx, cy) => {
    const seen = new Set([key(rx, ry)]);
    const q = [[rx, ry]];
    let min = rx + ry * 1000;
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (solid(nx, ny, cx, cy) || seen.has(key(nx, ny))) continue;
        seen.add(key(nx, ny));
        q.push([nx, ny]);
        min = Math.min(min, nx + ny * 1000);
      }
    }
    return { seen, min };
  };
  const start = region(W.x, W.y, crate.x, crate.y);
  const sKey = `${crate.x},${crate.y},${start.min}`;
  const parent = new Map([[sKey, null]]);
  const queue = [{ cx: crate.x, cy: crate.y, reg: start, k: sKey }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.cx === tx && cur.cy === ty) {
      const path = [];
      let k = cur.k;
      while (parent.get(k)) { const p = parent.get(k); path.push(p.dir); k = p.from; }
      return path.reverse();
    }
    for (let dir = 0; dir < 4; dir++) {
      const [dx, dy] = DIRS[dir];
      const bx = cur.cx - dx, by = cur.cy - dy;
      const nx = cur.cx + dx, ny = cur.cy + dy;
      if (!cur.reg.seen.has(key(bx, by))) continue;
      if (solid(nx, ny, -1, -1)) continue;
      const reg = region(cur.cx, cur.cy, nx, ny);
      const nk = `${nx},${ny},${reg.min}`;
      if (parent.has(nk)) continue;
      parent.set(nk, { from: cur.k, dir });
      queue.push({ cx: nx, cy: ny, reg, k: nk });
    }
  }
  return null;
}

function pushCrate(W, ci, tx, ty) {
  const route = crateRoute(W, ci, tx, ty);
  if (!route) return false;
  for (const dir of route) {
    const c = W.crates[ci];
    const bx = c.x - DIRS[dir][0];
    const by = c.y - DIRS[dir][1];
    if (!go(W, (x, y, d) => x === bx && y === by && d === dir)) return false;
    if (!applyW(W, 'f')) return false;
  }
  return true;
}

// Turn a flat action list into blocks, then fold repeated stretches into repeat blocks.
function toProgram(actions) {
  let nodes = [];
  for (const a of actions) {
    const last = nodes[nodes.length - 1];
    if (a === 'f' && last && last.t === 'fwd' && last.n < 9) last.n++;
    else if (a === 'f') nodes.push({ t: 'fwd', n: 1 });
    else nodes.push({ t: { l: 'left', r: 'right', p: 'pick', d: 'drop' }[a] });
  }
  const sig = (n) => JSON.stringify(n);
  for (let pass = 0; pass < 6; pass++) {
    let best = null;
    for (let w = 1; w <= 10; w++) {
      for (let i = 0; i + 2 * w <= nodes.length; i++) {
        const win = nodes.slice(i, i + w).map(sig).join('|');
        let k = 1;
        while (i + (k + 1) * w <= nodes.length && nodes.slice(i + k * w, i + (k + 1) * w).map(sig).join('|') === win) k++;
        if (k >= 2) {
          const saving = (k - 1) * countBlocks(nodes.slice(i, i + w)) - 1;
          if (saving > 0 && (!best || saving > best.saving)) best = { i, w, k, saving };
        }
      }
    }
    if (!best) break;
    nodes = [...nodes.slice(0, best.i), { t: 'repeat', n: Math.min(best.k, 30), body: nodes.slice(best.i, best.i + best.w) }, ...nodes.slice(best.i + best.k * best.w)];
  }
  return nodes;
}

function solve(level) {
  const W = makeWorld(level);
  const L = W.L;
  const byColor = (c) => W.items.map((it, i) => ({ it, i })).filter((o) => o.it.color === c);
  // 1) crates, 2) deliveries, 3) bricks onto build spots, 4) finish pad
  const taken = new Set();
  for (let i = 0; i < L.crates.length; i++) {
    // give each crate the first free target it can actually be pushed to
    const ti = L.targets.findIndex((t, k) => !taken.has(k) && crateRoute(W, i, t.x, t.y));
    if (ti < 0) return null;
    taken.add(ti);
    if (!pushCrate(W, i, L.targets[ti].x, L.targets[ti].y)) return null;
  }
  for (const bin of L.bins) {
    for (const { i } of byColor(bin.color)) if (!carry(W, i, bin.x, bin.y)) return null;
  }
  const binColors = new Set(L.bins.map((b) => b.color));
  const bricks = W.items.map((it, i) => ({ it, i })).filter((o) => !binColors.has(o.it.color));
  for (let s = 0; s < L.slots.length; s++) {
    if (!bricks[s]) return null;
    if (!carry(W, bricks[s].i, L.slots[s].x, L.slots[s].y)) return null;
  }
  if (L.goals.length) {
    const g = L.goals[0];
    if (!go(W, (x, y) => x === g.x && y === g.y)) return null;
  }
  return toProgram(W.out);
}

// ---- level construction ------------------------------------------------------------------
function build(seq, attemptNo) {
  const info = campaignInfo(seq);
  const tasks = info.stage.tasks;
  const rng = mulberry(hashStr('c' + seq) + attemptNo * 7919);
  const R = (n) => Math.floor(rng() * n);
  const pickOf = (arr) => arr[R(arr.length)];
  const j = info.n - 1;

  const area = 18 + 15 * tasks.length + j * 3;
  const W = Math.max(5, Math.min(14, Math.round(Math.sqrt(area * 1.5))));
  const H = Math.max(4, Math.min(10, Math.round(area / W)));
  const g = Array.from({ length: H + 2 }, (_, y) => Array.from({ length: W + 2 }, (_, x) => (x === 0 || y === 0 || x === W + 1 || y === H + 1 ? '#' : '.')));
  const inside = [];
  for (let y = 1; y <= H; y++) for (let x = 1; x <= W; x++) inside.push([x, y]);

  const connected = () => {
    const free = inside.filter(([x, y]) => g[y][x] !== '#');
    if (!free.length) return false;
    const seen = new Set([key(...free[0])]);
    const q = [free[0]];
    while (q.length) {
      const [x, y] = q.pop();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (g[ny][nx] === '#' || seen.has(key(nx, ny))) continue;
        seen.add(key(nx, ny)); q.push([nx, ny]);
      }
    }
    return seen.size === free.length;
  };
  const wallCount = Math.floor(W * H * Math.min(0.13, 0.01 + seq * 0.0013));
  for (let n = 0, tries = 0; n < wallCount && tries < 60; tries++) {
    const [x, y] = pickOf(inside);
    if (g[y][x] !== '.') continue;
    g[y][x] = '#';
    if (connected()) n++; else g[y][x] = '.';
  }

  const reserved = new Set();
  const isFree = (x, y) => x >= 1 && y >= 1 && x <= W && y <= H && g[y][x] === '.' && !reserved.has(key(x, y));
  const freeCells = () => inside.filter(([x, y]) => isFree(x, y));
  const openNeighbours = (x, y) => DIRS.filter(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] === '.').length;
  const put = (x, y, ch) => { g[y][x] = ch; reserved.add(key(x, y)); };

  // start
  const left = freeCells().filter(([x]) => x <= Math.ceil(W / 3));
  const [sx, sy] = pickOf(left.length ? left : freeCells());
  put(sx, sy, '>');

  const legend = [];
  const used = new Set();
  const theme = { colors: {} };
  let crateN = 0;

  for (const task of tasks) {
    if (task in TASK_INFO) {
      const ti = TASK_INFO[task];
      const cnt = task === 'water' ? 1 + (j >= 3 ? 1 : 0) : 1 + (j >= 4 ? 1 : 0);
      const bins = freeCells().filter(([x, y]) => openNeighbours(x, y) >= 2);
      if (!bins.length) return null;
      const [bx, by] = pickOf(bins);
      put(bx, by, COLOR_CHAR[ti.color].toUpperCase());
      for (let k = 0; k < cnt; k++) {
        const cells = freeCells();
        if (!cells.length) return null;
        const [ix, iy] = pickOf(cells);
        put(ix, iy, COLOR_CHAR[ti.color]);
      }
      used.add(ti.color);
      theme.colors[ti.color] = { item: ti.item, bin: ti.bin };
      legend.push({ color: ti.color, item: ti.itemName, bin: ti.binName });
    } else if (task === 'push') {
      let placed = false;
      for (let t = 0; t < 40 && !placed; t++) {
        const cells = freeCells();
        if (!cells.length) return null;
        const [cx, cy] = pickOf(cells);
        const dir = R(4);
        const [dx, dy] = DIRS[dir];
        const dist = 1 + R(2 + Math.min(3, Math.floor(seq / 12)));
        const line = [];
        for (let s = 1; s <= dist; s++) line.push([cx + dx * s, cy + dy * s]);
        const behind = [cx - dx, cy - dy];
        if (!line.every(([x, y]) => isFree(x, y)) || !isFree(...behind)) continue;
        put(cx, cy, 'c');
        line.slice(0, -1).forEach(([x, y]) => reserved.add(key(x, y)));
        put(line[line.length - 1][0], line[line.length - 1][1], 'x');
        reserved.add(key(...behind));
        placed = true; crateN++;
      }
      if (!placed) return null;
    } else if (task === 'build') {
      const color = ['yellow', 'red', 'green', 'blue'].find((c) => !used.has(c));
      if (!color) return null;
      const n = 2 + Math.floor(j / 2) + (info.districtIdx >= 3 ? 1 : 0);
      const spots = [];
      for (let y = 1; y < H; y++) for (let x = 1; x + n - 1 <= W; x++) {
        let ok = true;
        for (let k = 0; k < n && ok; k++) ok = isFree(x + k, y) && isFree(x + k, y + 1);
        if (ok) spots.push([x, y]);
      }
      if (!spots.length) return null;
      const [x0, y0] = pickOf(spots);
      for (let k = 0; k < n; k++) { put(x0 + k, y0, 'o'); reserved.add(key(x0 + k, y0 + 1)); }
      for (let k = 0; k < n; k++) {
        const cells = freeCells();
        if (!cells.length) return null;
        const [ix, iy] = pickOf(cells);
        put(ix, iy, COLOR_CHAR[color]);
      }
      used.add(color);
      theme.colors[color] = { item: 'brick', bin: null };
      legend.push({ color, item: 'Bricks', bin: 'Wall spots' });
    } else if (task === 'return') {
      const cells = freeCells().sort((a, b) => Math.abs(b[0] - sx) + Math.abs(b[1] - sy) - (Math.abs(a[0] - sx) + Math.abs(a[1] - sy)));
      if (!cells.length) return null;
      const [gx, gy] = cells[R(Math.max(1, Math.ceil(cells.length * 0.3)))];
      put(gx, gy, '*');
    }
  }

  const map = g.map((r) => r.join(''));
  // one target per crate: the generator wrote them in pairs, re-order so crate i matches target i
  const has = (t) => tasks.includes(t);
  const tip = has('push') && has('build')
    ? 'Plan the order: push crates first, then fetch bricks. A loop saves blocks on repeated moves.'
    : has('push') ? 'Drive straight into a crate to push it. It moves one cell per step, and you need the Plow.'
    : has('build') ? 'Stand next to a build spot, face it, and put the brick down.'
    : tasks.length > 2 ? 'Do one job at a time and look for a pattern you can put in a repeat block.'
    : 'Pick up with the Gripper, turn to face the bin, then put down.';
  const brief = [
    ...tasks.filter((t) => t in TASK_INFO).map((t) => TASK_INFO[t].verb),
    ...(has('push') ? [`Push ${crateN > 1 ? 'every crate' : 'the crate'} onto ${crateN > 1 ? 'its' : 'the'} X`] : []),
    ...(has('build') ? ['Build the wall by putting a brick on every marked spot'] : []),
    ...(has('return') ? ['Then park on the finish pad'] : []),
  ].join('. ') + '.';
  const tier = seq <= 15 ? 'Easy' : seq <= 50 ? 'Medium' : seq <= 80 ? 'Hard' : 'Expert';

  return {
    id: 'c' + seq,
    name: `${info.stage.name} ${info.n}`,
    tier,
    brief,
    tip,
    map,
    theme,
    legend,
    district: info.district.id,
    par: [],
  };
}

const cache = new Map();

export function getCampaignLevel(id) {
  const m = /^c(\d{1,3})$/.exec(id || '');
  if (!m) return undefined;
  const seq = Number(m[1]);
  if (seq < 1 || seq > CAMPAIGN_SIZE) return undefined;
  if (cache.has(id)) return cache.get(id);
  for (let attempt = 0; attempt < 400; attempt++) {
    const level = build(seq, attempt);
    if (!level) continue;
    // crates and targets were placed as pairs in the same order, so crate i matches target i
    const par = solve(level);
    if (!par || countBlocks(par) > 148) continue;
    const check = simulate(level, par, minimalVehicle(level, par));
    if (!check.solved) continue;
    level.par = par;
    cache.set(id, level);
    return level;
  }
  return undefined;
}
