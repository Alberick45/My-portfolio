import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { parseLevel, type Level, type Step, type Vehicle } from '../../../shared/game/engine';

interface Props {
  level: Level;
  step: Step;
  angle: number; // degrees, 0 = facing north (-z), clockwise positive
  vehicle: Vehicle;
}

const COLORS: Record<string, number> = { red: 0xd9453a, blue: 0x2f7be0, yellow: 0xf2c230, green: 0x3fae4a };

const mat = (color: number, rough = 0.6, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const box = (w: number, h: number, d: number, color: number, rough = 0.6) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough));

// Items, drawn to match what they are in the story of the level.
function buildItem(shape: string, color: number): THREE.Object3D {
  const g = new THREE.Group();
  if (shape === 'jerrycan') {
    const body = box(0.34, 0.4, 0.2, color, 0.4);
    body.position.y = 0.2;
    const cap = box(0.1, 0.07, 0.1, 0x222222);
    cap.position.set(-0.08, 0.43, 0);
    const handle = box(0.12, 0.05, 0.05, 0x222222);
    handle.position.set(0.07, 0.42, 0);
    g.add(body, cap, handle);
  } else if (shape === 'bag') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), mat(color, 0.8));
    m.scale.set(1, 0.85, 1);
    m.position.y = 0.2;
    const tie = box(0.08, 0.1, 0.08, 0x333333);
    tie.position.y = 0.43;
    g.add(m, tie);
  } else if (shape === 'bottle') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 14), mat(color, 0.25));
    body.position.y = 0.16;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.12, 12), mat(color, 0.25));
    neck.position.y = 0.38;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), mat(0xf2f2f2));
    cap.position.y = 0.46;
    g.add(body, neck, cap);
  } else if (shape === 'brick') {
    const b = box(0.56, 0.24, 0.3, color, 0.85);
    b.position.y = 0.12;
    g.add(b);
  } else {
    const b = box(0.42, 0.42, 0.42, color, 0.45);
    b.position.y = 0.21;
    g.add(b);
  }
  g.traverse((o) => { o.castShadow = true; });
  return g;
}

function buildBin(shape: string | null, color: number): THREE.Group {
  const g = new THREE.Group();
  if (shape === 'school') {
    const walls = box(0.86, 0.5, 0.78, 0xe9e2cf, 0.8);
    walls.position.y = 0.25;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.34, 4), mat(0xb5442e, 0.8));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.67;
    const door = box(0.2, 0.3, 0.04, 0x5b3a22);
    door.position.set(0, 0.16, 0.4);
    const band = box(0.86, 0.1, 0.8, color, 0.5);
    band.position.y = 0.42;
    const pole = box(0.03, 0.4, 0.03, 0x444444);
    pole.position.set(0.3, 0.95, 0);
    const flag = box(0.22, 0.14, 0.02, color);
    flag.position.set(0.41, 1.08, 0);
    g.add(walls, roof, door, band, pole, flag);
  } else {
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.36, 28, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide }));
    wall.position.y = 0.18;
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), mat(0x1a1a1a));
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.y = 0.02;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 8, 28), mat(0x222222));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.36;
    g.add(wall, bottom, rim);
  }
  g.traverse((o) => { o.castShadow = true; });
  return g;
}

function buildCrate(): THREE.Group {
  const g = new THREE.Group();
  const body = box(0.78, 0.7, 0.78, 0xa9794a, 0.9);
  body.position.y = 0.35;
  g.add(body);
  for (const y of [0.06, 0.64]) {
    const strip = box(0.82, 0.08, 0.82, 0x6f4b2b, 0.9);
    strip.position.y = y;
    g.add(strip);
  }
  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) {
    const post = box(0.08, 0.7, 0.08, 0x6f4b2b, 0.9);
    post.position.set(x, 0.35, z);
    g.add(post);
  }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  return g;
}

const decal = (draw: (c: CanvasRenderingContext2D, s: number) => void) => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  draw(c, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
};

function buildRobot(v: Vehicle): { group: THREE.Group; held: THREE.Group } {
  const g = new THREE.Group();
  const body = box(0.5, 0.22, 0.66, 0x4a5160);
  body.position.y = 0.2;
  g.add(body);
  const deck = box(0.34, 0.1, 0.34, 0x2e3440);
  deck.position.set(0, 0.36, 0.08);
  g.add(deck);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0x7dffc4 }));
  led.position.set(0, 0.44, 0.08);
  g.add(led);
  const r = v.turbo ? 0.14 : 0.1;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.turbo ? 0.13 : 0.1, 18), mat(0x0d0f13, 0.9));
      w.rotation.z = Math.PI / 2;
      w.position.set(sx * 0.3, r, sz * 0.22);
      g.add(w);
      if (v.turbo) {
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.14, 12), mat(0xff6a2b, 0.4));
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(w.position);
        g.add(hub);
      }
    }
  }
  if (v.turbo) {
    const wing = box(0.5, 0.04, 0.12, 0xff6a2b);
    wing.position.set(0, 0.5, 0.34);
    const post = box(0.04, 0.16, 0.04, 0x333333);
    post.position.set(-0.15, 0.42, 0.34);
    const post2 = post.clone();
    post2.position.x = 0.15;
    g.add(wing, post, post2);
  }
  if (v.gripper) {
    const arm = box(0.28, 0.1, 0.22, 0xf2c230);
    arm.position.set(0, 0.28, -0.42);
    g.add(arm);
    for (const sx of [-1, 1]) {
      const f = box(0.06, 0.12, 0.2, 0xa37d0e);
      f.position.set(sx * 0.12, 0.28, -0.56);
      g.add(f);
    }
  }
  if (v.plow) {
    const blade = box(0.74, 0.22, 0.07, 0xc6ccd4, 0.35);
    blade.position.set(0, 0.17, -0.5);
    blade.rotation.x = -0.12;
    const arm1 = box(0.05, 0.05, 0.22, 0x555b66);
    arm1.position.set(-0.22, 0.16, -0.4);
    const arm2 = arm1.clone();
    arm2.position.x = 0.22;
    g.add(blade, arm1, arm2);
  }
  const dot = (x: number, y: number, z: number, color: number, size = 0.03) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 8, 8), new THREE.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    g.add(m);
  };
  // Ultrasonic: the familiar two round "eyes" on a small mast.
  if (v.ultrasonic) {
    const mast = box(0.04, 0.16, 0.04, 0x333333);
    mast.position.set(0, 0.5, -0.1);
    const head = box(0.2, 0.1, 0.12, 0x2e3440);
    head.position.set(0, 0.62, -0.1);
    g.add(mast, head);
    for (const sx of [-1, 1]) dot(sx * 0.06, 0.62, -0.17, 0xff6a2b);
  }
  // IR obstacle sensor: one small dark module with a red emitter, low on the front.
  if (v.ir) {
    const mod = box(0.12, 0.07, 0.05, 0x1f2430);
    mod.position.set(v.ultrasonic ? 0.16 : 0, 0.3, -0.34);
    g.add(mod);
    dot(v.ultrasonic ? 0.16 : 0, 0.3, -0.375, 0xff3b3b, 0.025);
  }
  // Line sensor: a plate under the nose with a white glow on the floor.
  if (v.line) {
    const plate = box(0.2, 0.03, 0.08, 0x1f2430);
    plate.position.set(0, 0.08, -0.3);
    g.add(plate);
    dot(0, 0.07, -0.3, 0xf5f5f5, 0.025);
  }
  // Colour sensor: a small head with red, green and blue lamps.
  if (v.color) {
    const head = box(0.14, 0.08, 0.06, 0x2e3440);
    head.position.set(-0.16, 0.34, -0.36);
    g.add(head);
    dot(-0.2, 0.34, -0.395, 0xd9453a, 0.02);
    dot(-0.16, 0.34, -0.395, 0x3fae4a, 0.02);
    dot(-0.12, 0.34, -0.395, 0x2f7be0, 0.02);
  }
  const held = new THREE.Group();
  held.position.set(0, 0.42, v.gripper ? -0.46 : -0.3);
  held.visible = false;
  g.add(held);
  g.traverse((o) => { o.castShadow = true; });
  return { group: g, held };
}

const Board3D: React.FC<Props> = ({ level, step, angle, vehicle }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const live = useRef({ step, angle });
  live.current = { step, angle };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const L = parseLevel(level);
    const themeOf = (color: string) => level.theme?.colors?.[color];
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x17181b);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const cx = L.w / 2;
    const cz = L.h / 2;

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
    const dist = Math.max(L.w * 0.72, L.h) * 1.05 + 1.5;
    camera.position.set(cx, dist * 0.9, cz + dist * 0.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(cx, 0, cz);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 4;
    controls.maxDistance = dist * 2;
    controls.enablePan = false;
    controls.update();

    scene.add(new THREE.HemisphereLight(0xffffff, 0x25302c, 0.85));
    const sun = new THREE.DirectionalLight(0xfff2d6, 1.5);
    sun.position.set(cx + 5, 14, cz + 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    const ext = Math.max(L.w, L.h) * 0.8;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 50;
    sun.target.position.set(cx, 0, cz);
    scene.add(sun, sun.target);

    // floor: tiles drawn on a canvas texture (white tiles, black lines)
    const tex = document.createElement('canvas');
    tex.width = L.w * 64;
    tex.height = L.h * 64;
    const c = tex.getContext('2d')!;
    c.fillStyle = '#f4f4ef';
    c.fillRect(0, 0, tex.width, tex.height);
    c.strokeStyle = '#15171c';
    c.lineWidth = 3;
    for (let i = 0; i <= L.w; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, tex.height); c.stroke(); }
    for (let i = 0; i <= L.h; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(tex.width, i * 64); c.stroke(); }
    const floorTex = new THREE.CanvasTexture(tex);
    floorTex.colorSpace = THREE.SRGBColorSpace;
    floorTex.anisotropy = 4;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    floor.receiveShadow = true;
    scene.add(floor);

    const rim = (w: number, d: number, x: number, z: number) => {
      const m = box(w, 0.3, d, 0x16191f);
      m.position.set(x, 0.15, z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    };
    rim(L.w + 0.6, 0.3, cx, -0.15);
    rim(L.w + 0.6, 0.3, cx, L.h + 0.15);
    rim(0.3, L.h, -0.15, cz);
    rim(0.3, L.h, L.w + 0.15, cz);

    const pad = (x: number, y: number, color: number) => {
      const m = box(0.88, 0.04, 0.88, color, 0.8);
      m.position.set(x + 0.5, 0.025, y + 0.5);
      m.receiveShadow = true;
      scene.add(m);
    };
    pad(L.start.x, L.start.y, 0x1d9a8a);
    L.goals.forEach((g) => pad(g.x, g.y, 0xe8643a));

    // crate targets (orange X) and build spots (dashed outline)
    L.targets.forEach((t) => {
      const m = decal((cc, s) => {
        cc.strokeStyle = '#ff6a2b'; cc.lineWidth = 12; cc.lineCap = 'round';
        cc.strokeRect(14, 14, s - 28, s - 28);
        cc.beginPath(); cc.moveTo(36, 36); cc.lineTo(s - 36, s - 36); cc.moveTo(s - 36, 36); cc.lineTo(36, s - 36); cc.stroke();
      });
      m.position.set(t.x + 0.5, 0.03, t.y + 0.5);
      scene.add(m);
    });
    L.slots.forEach((t) => {
      const m = decal((cc, s) => {
        cc.strokeStyle = '#2f7be0'; cc.lineWidth = 9; cc.setLineDash([16, 12]);
        cc.strokeRect(16, 30, s - 32, s - 60);
      });
      m.position.set(t.x + 0.5, 0.03, t.y + 0.5);
      scene.add(m);
    });

    L.walls.forEach((k) => {
      const [x, y] = k.split(',').map(Number);
      const w = box(1, 0.36, 1, 0x2b2f36, 0.85);
      w.position.set(x + 0.5, 0.18, y + 0.5);
      w.castShadow = true;
      w.receiveShadow = true;
      scene.add(w);
    });

    // bins, with a small stack that grows as items are delivered
    const stacks: Record<string, THREE.Mesh[]> = {};
    L.bins.forEach((b) => {
      const col = COLORS[b.color];
      const bin = buildBin(themeOf(b.color)?.bin ?? 'bin', col);
      bin.position.set(b.x + 0.5, 0, b.y + 0.5);
      scene.add(bin);
      const isSchool = themeOf(b.color)?.bin === 'school';
      const list: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const s = box(0.16, 0.16, 0.16, col);
        s.visible = false;
        s.position.set(b.x + 0.5 + (isSchool ? -0.5 : (i % 2) * 0.17 - 0.08), isSchool ? 0.1 : 0.2 + Math.floor(i / 2) * 0.16, b.y + 0.5 + (isSchool ? 0.6 - i * 0.18 : 0));
        scene.add(s);
        list.push(s);
      }
      stacks[`${b.x},${b.y}`] = list;
    });

    const itemObjs = L.items.map((it) => {
      const o = buildItem(themeOf(it.color)?.item ?? 'cube', COLORS[it.color]);
      o.position.set(it.x + 0.5, 0, it.y + 0.5);
      scene.add(o);
      return o;
    });
    const crateObjs = L.crates.map((cr) => {
      const o = buildCrate();
      o.position.set(cr.x + 0.5, 0, cr.y + 0.5);
      scene.add(o);
      return o;
    });

    const { group: robot, held } = buildRobot(vehicle);
    robot.position.set(L.start.x + 0.5, 0, L.start.y + 0.5);
    scene.add(robot);
    const heldObjs = L.items.map((it) => {
      const o = buildItem(themeOf(it.color)?.item ?? 'cube', COLORS[it.color]);
      o.scale.setScalar(0.75);
      o.visible = false;
      held.add(o);
      return o;
    });

    const resize = () => {
      const w = mount.clientWidth || 600;
      const h = mount.clientHeight || 400;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let raf = 0;
    const tx = new THREE.Vector3();
    let rotY = 0;
    const tick = () => {
      const { step: s, angle: a } = live.current;
      tx.set(s.x + 0.5, 0, s.y + 0.5);
      const k = reduce ? 1 : 0.18;
      robot.position.lerp(tx, k);
      const targetRot = (-a * Math.PI) / 180;
      rotY += (targetRot - rotY) * k;
      robot.rotation.y = rotY;

      held.visible = s.held >= 0;
      heldObjs.forEach((o, i) => { o.visible = i === s.held; });

      const counts: Record<string, number> = {};
      s.items.forEach((it, i) => {
        const o = itemObjs[i];
        // After a level switch the step can briefly belong to the previous level.
        if (!o) return;
        if (it[2] === 0) {
          o.visible = true;
          o.position.set(it[0] + 0.5, 0, it[1] + 0.5);
        } else {
          o.visible = false;
          if (it[2] === 2) counts[`${it[0]},${it[1]}`] = (counts[`${it[0]},${it[1]}`] || 0) + 1;
        }
      });
      Object.entries(stacks).forEach(([kk, list]) => list.forEach((m, i) => { m.visible = i < (counts[kk] || 0); }));
      (s.crates || []).forEach((cr, i) => {
        const o = crateObjs[i];
        if (o) o.position.lerp(tx.set(cr[0] + 0.5, 0, cr[1] + 0.5), reduce ? 1 : 0.25);
      });

      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mt)) mt.forEach((x) => x.dispose());
        else mt?.dispose();
      });
      floorTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [level, vehicle]);

  return (
    <div
      ref={mountRef}
      className="w-full overflow-hidden rounded-md"
      style={{ aspectRatio: String(Math.min(1.5, Math.max(1.05, level.map[0].length / (level.map.length + 2.5)))) }}
      role="img"
      aria-label={`3D arena: ${level.name}. ${level.brief} Drag to rotate the view.`}
    />
  );
};

export default Board3D;
