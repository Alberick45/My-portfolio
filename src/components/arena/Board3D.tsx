import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { parseLevel, type Level, type Step } from '../../../shared/game/engine';

interface Props {
  level: Level;
  step: Step;
  angle: number; // degrees, 0 = facing north (-z), clockwise positive
}

const COLORS: Record<string, number> = { red: 0xd93a3a, blue: 0x2f6fe0, yellow: 0xf2c230, green: 0x3fae4a };

const box = (w: number, h: number, d: number, color: number, rough = 0.6) =>
  new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.1 }));

function buildRobot(): { group: THREE.Group; held: THREE.Mesh } {
  const g = new THREE.Group();
  const body = box(0.5, 0.22, 0.66, 0x4a5160);
  body.position.y = 0.2;
  g.add(body);
  const deck = box(0.34, 0.1, 0.34, 0x2e3440);
  deck.position.set(0, 0.36, 0.04);
  g.add(deck);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0x7dffc4 }));
  led.position.set(0, 0.44, 0.04);
  g.add(led);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 18), new THREE.MeshStandardMaterial({ color: 0x0d0f13, roughness: 0.9 }));
      w.rotation.z = Math.PI / 2;
      w.position.set(sx * 0.3, 0.1, sz * 0.22);
      g.add(w);
    }
  }
  // gripper (front = -z)
  const arm = box(0.28, 0.1, 0.22, 0xf2c230);
  arm.position.set(0, 0.26, -0.42);
  g.add(arm);
  for (const sx of [-1, 1]) {
    const f = box(0.06, 0.12, 0.2, 0xa37d0e);
    f.position.set(sx * 0.12, 0.26, -0.56);
    g.add(f);
  }
  const held = box(0.26, 0.26, 0.26, 0xffffff);
  held.position.set(0, 0.45, -0.46);
  held.visible = false;
  g.add(held);
  g.traverse((o) => {
    o.castShadow = true;
  });
  return { group: g, held };
}

const Board3D: React.FC<Props> = ({ level, step, angle }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const live = useRef({ step, angle });
  live.current = { step, angle };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const L = parseLevel(level);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x0b1210);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const cx = L.w / 2;
    const cz = L.h / 2;

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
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
    sun.position.set(cx + 5, 12, cz + 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    const ext = Math.max(L.w, L.h) * 0.8;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 40;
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

    // arena rim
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

    L.walls.forEach((k) => {
      const [x, y] = k.split(',').map(Number);
      const w = box(1, 0.36, 1, 0x2b2f36, 0.85);
      w.position.set(x + 0.5, 0.18, y + 0.5);
      w.castShadow = true;
      w.receiveShadow = true;
      scene.add(w);
    });

    // bins: open cylinders
    const binFill: Record<string, THREE.Mesh> = {};
    L.bins.forEach((b) => {
      const col = COLORS[b.color];
      const bin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.32, 0.34, 28, 1, true),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, side: THREE.DoubleSide }),
      );
      bin.position.set(b.x + 0.5, 0.17, b.y + 0.5);
      bin.castShadow = true;
      scene.add(bin);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
      bottom.rotation.x = -Math.PI / 2;
      bottom.position.set(b.x + 0.5, 0.02, b.y + 0.5);
      scene.add(bottom);
      const stack = box(0.34, 0.34, 0.34, col);
      stack.position.set(b.x + 0.5, 0.2, b.y + 0.5);
      stack.visible = false;
      scene.add(stack);
      binFill[`${b.x},${b.y}`] = stack;
    });

    // cubes
    const cubes = L.items.map((it) => {
      const m = box(0.42, 0.42, 0.42, COLORS[it.color], 0.45);
      m.position.set(it.x + 0.5, 0.21, it.y + 0.5);
      m.castShadow = true;
      scene.add(m);
      return m;
    });

    const { group: robot, held } = buildRobot();
    robot.position.set(L.start.x + 0.5, 0, L.start.y + 0.5);
    scene.add(robot);

    let heldItem = -1;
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

      if (s.held !== heldItem) {
        heldItem = s.held;
        held.visible = heldItem >= 0;
        if (heldItem >= 0) (held.material as THREE.MeshStandardMaterial).color.setHex(COLORS[L.items[heldItem].color]);
      }
      Object.values(binFill).forEach((m) => (m.visible = false));
      s.items.forEach((it, i) => {
        const m = cubes[i];
        if (it[2] === 0) {
          m.visible = true;
          m.position.set(it[0] + 0.5, 0.21, it[1] + 0.5);
        } else if (it[2] === 2) {
          m.visible = false;
          const f = binFill[`${it[0]},${it[1]}`];
          if (f) {
            f.visible = true;
            (f.material as THREE.MeshStandardMaterial).color.setHex(COLORS[L.items[i].color]);
          }
        } else m.visible = false; // held: drawn on the gripper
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
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      floorTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [level]);

  return (
    <div
      ref={mountRef}
      className="aspect-[4/3] w-full overflow-hidden rounded-lg"
      role="img"
      aria-label={`3D arena: ${level.name}. ${level.brief} Drag to rotate the view.`}
    />
  );
};

export default Board3D;
