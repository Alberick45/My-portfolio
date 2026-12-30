import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// A procedurally modelled ESP32 dev board on a wooden bench: PBR materials with
// procedural noise, image-based lighting, soft shadows and instanced parts.
// Nothing is downloaded; every shape and texture is made here.
export interface Bench {
  setExploded(v: boolean): void;
  turn(by: number): void;
  zoom(factor: number): void;
  select(part: string): void;
  reset(): void;
  dispose(): void;
}

const canvasTexture = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, color = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// Grey speckle used as a roughness map so surfaces are not uniformly shiny.
const grain = () => {
  const t = canvasTexture(256, 256, (g) => {
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 150 + Math.random() * 90;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
};

const wood = () =>
  canvasTexture(1024, 1024, (g) => {
    g.fillStyle = '#4a2f1f';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 900; i++) {
      const y = Math.random() * 1024;
      const light = Math.random() > 0.5;
      g.strokeStyle = light ? `rgba(160,108,66,${Math.random() * 0.22})` : `rgba(28,15,8,${Math.random() * 0.35})`;
      g.lineWidth = 0.5 + Math.random() * 3;
      const phase = Math.random() * 6;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x / 190 + phase + y / 90) * 7);
      g.stroke();
    }
    // Plank joints.
    g.fillStyle = 'rgba(10,5,3,.6)';
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 3);
  });

// White printing on the green board: part names, pin numbers, outlines.
const silkscreen = () =>
  canvasTexture(1400, 840, (g) => {
    g.strokeStyle = g.fillStyle = 'rgba(232,238,230,.85)';
    g.lineWidth = 3;
    g.font = 'bold 26px monospace';
    g.textAlign = 'center';
    const pins = ['3V3', 'EN', 'VP', 'VN', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', 'D2', 'D3', 'CMD', '5V'];
    pins.forEach((p, i) => {
      const x = 700 + (-2.7 + i * 0.3) * 200;
      g.fillText(p, x, 92);
      g.fillText(String(i + 1), x, 772);
    });
    g.font = 'bold 34px monospace';
    g.fillText('ALBERT·32  REV.C', 1080, 690);
    g.font = '24px monospace';
    g.fillText('PWR', 1270, 650);
    g.fillText('BOOT', 200, 630);
    g.fillText('EN', 200, 240);
    g.strokeRect(440, 185, 520, 470);
  });

const moduleLabel = () =>
  canvasTexture(512, 400, (g) => {
    g.fillStyle = 'rgba(40,42,46,.9)';
    g.textAlign = 'center';
    g.font = 'bold 78px sans-serif';
    g.fillText('ESP32', 256, 150);
    g.font = '34px monospace';
    g.fillText('WROOM-32', 256, 210);
    g.fillText('ALBERT·32', 256, 262);
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 3;
    g.strokeRect(24, 24, 464, 352);
  });

export function createBench(host: HTMLElement, reduced: boolean, onPick: (part: string) => void): Bench {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = 'pan-y';

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.5;
  scene.fog = new THREE.Fog('#0f1012', 18, 34);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // A warm desk lamp, a cool fill and an orange rim light.
  const lamp = new THREE.DirectionalLight('#ffd9b0', 2.6);
  lamp.position.set(4.5, 8, 3);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 6;
  lamp.shadow.bias = -0.0004;
  const sc = lamp.shadow.camera;
  sc.left = sc.bottom = -7;
  sc.right = sc.top = 7;
  scene.add(lamp);
  const fill = new THREE.DirectionalLight('#8fb4ff', 0.5);
  fill.position.set(-6, 3, 2);
  scene.add(fill);
  const rim = new THREE.PointLight('#ff8a55', 25, 18);
  rim.position.set(-4, 2, -4);
  scene.add(rim);

  const textures: THREE.Texture[] = [];
  const keep = <T extends THREE.Texture>(t: T) => (textures.push(t), t);
  const rough = keep(grain());

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ map: keep(wood()), roughness: 0.62, roughnessMap: rough }),
  );
  (table.material as THREE.MeshStandardMaterial).map!.wrapS = THREE.RepeatWrapping;
  (table.material as THREE.MeshStandardMaterial).map!.wrapT = THREE.RepeatWrapping;
  (table.material as THREE.MeshStandardMaterial).map!.repeat.set(3, 3);
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.75;
  table.receiveShadow = true;
  scene.add(table);

  const rig = new THREE.Group();
  scene.add(rig);

  // Layers lift apart in the exploded view.
  const layers: { g: THREE.Group; lift: number }[] = [];
  const layer = (lift: number) => {
    const g = new THREE.Group();
    rig.add(g);
    layers.push({ g, lift });
    return g;
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) =>
    add(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.2), m, x, y, z, parent);

  const pcb = new THREE.MeshPhysicalMaterial({ color: '#0b3a2c', roughness: 0.72, roughnessMap: rough, clearcoat: 0.8, clearcoatRoughness: 0.28 });
  const gold = new THREE.MeshStandardMaterial({ color: '#e0b255', metalness: 1, roughness: 0.28 });
  const steel = new THREE.MeshStandardMaterial({ color: '#c6cbd2', metalness: 1, roughness: 0.42, roughnessMap: rough });
  const black = new THREE.MeshPhysicalMaterial({ color: '#141518', roughness: 0.55, roughnessMap: rough, clearcoat: 0.25 });
  const hole = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 1 });

  const base = layer(0);
  box(7, 0.2, 4.2, pcb, 0, 0, 0, base);
  const silk = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 4.2),
    new THREE.MeshStandardMaterial({ map: keep(silkscreen()), transparent: true, roughness: 0.8 }),
  );
  silk.rotation.x = -Math.PI / 2;
  silk.position.y = 0.102;
  silk.receiveShadow = true;
  base.add(silk);

  // Standoffs hold the board above the table; screw heads on top.
  [[-3.2, -1.75], [3.2, -1.75], [-3.2, 1.75], [3.2, 1.75]].forEach(([x, z]) => {
    add(new THREE.CylinderGeometry(0.16, 0.16, 0.65, 6), gold, x, -0.42, z, base);
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 24), steel, x, 0.14, z, base);
    box(0.19, 0.02, 0.04, hole, x, 0.185, z, base);
  });

  // Copper traces under the solder mask, with a faint signal running along them.
  const trace = new THREE.MeshPhysicalMaterial({ color: '#1d6b4a', metalness: 0.6, roughness: 0.4, clearcoat: 1 });
  const routes = [
    [[-3.0, -1.2], [-2, -1.2], [-1.5, -0.7], [-0.7, -0.7]],
    [[-3.0, 0.2], [-1.6, 0.2], [-1.2, 0.6], [-0.7, 0.6]],
    [[-2.9, 1.2], [-1.2, 1.2], [-0.7, 0.9]],
    [[3.0, -1.2], [2.4, -1.2], [1.8, -0.6], [1.3, -0.6]],
    [[3.0, 0.8], [2.2, 0.8], [1.9, 0.5], [1.3, 0.5]],
    [[0.3, 1.6], [0.3, 1.1]],
  ].map((r) => r.map(([x, z]) => new THREE.Vector3(x, 0.108, z)));
  routes.forEach((r) => {
    for (let i = 1; i < r.length; i++) {
      const a = r[i - 1], b = r[i];
      const seg = box(a.distanceTo(b) + 0.03, 0.012, 0.055, trace, (a.x + b.x) / 2, a.y, (a.z + b.z) / 2, base);
      seg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    }
  });
  const signalMat = new THREE.MeshBasicMaterial({ color: '#7dffc4', transparent: true, opacity: 0.8 });
  const signals = routes.map(() => add(new THREE.SphereGeometry(0.035, 10, 8), signalMat, 0, 0, 0, base));
  signals.forEach((s) => (s.castShadow = false));
  const lengths = routes.map((r) => r.slice(1).map((p, i) => p.distanceTo(r[i])));

  // Instanced vias, solder joints, pins and passives.
  const dummy = new THREE.Object3D();
  const instanced = (geo: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number][], parent: THREE.Object3D) => {
    const mesh = new THREE.InstancedMesh(geo, m, at.length);
    at.forEach((p, i) => {
      dummy.position.set(...p);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  };
  const header: [number, number, number][] = [];
  for (let i = 0; i < 38; i++) header.push([-2.7 + (i % 19) * 0.3, 0, i < 19 ? -1.92 : 1.92]);
  instanced(new THREE.TorusGeometry(0.065, 0.028, 8, 16).rotateX(Math.PI / 2), gold, header.map(([x, , z]) => [x, 0.11, z]), base);
  instanced(
    new THREE.CylinderGeometry(0.035, 0.035, 0.015, 10),
    gold,
    Array.from({ length: 70 }, () => [(Math.random() - 0.5) * 5.6, 0.108, (Math.random() - 0.5) * 2.8] as [number, number, number]),
    base,
  );

  const pins = layer(0.45);
  instanced(new THREE.BoxGeometry(0.075, 0.6, 0.075), gold, header.map(([x, , z]) => [x, 0.24, z]), pins);
  box(5.7, 0.2, 0.2, black, 0, 0.2, -1.92, pins);
  box(5.7, 0.2, 0.2, black, 0, 0.2, 1.92, pins);

  const parts = layer(1);
  const passives: [number, number][] = [[-2.2, -0.7], [-2.2, -0.4], [-2.2, 0.75], [-1.65, 0.95], [1.8, -0.15], [1.8, 0.15], [2.4, 0.35], [-1.75, -0.2], [1.6, 1.25], [2.05, 1.25], [-1.3, -1.25], [1.7, -1.2]];
  instanced(new THREE.BoxGeometry(0.22, 0.1, 0.15), black, passives.map(([x, z]) => [x, 0.155, z]), parts);
  instanced(
    new THREE.BoxGeometry(0.07, 0.11, 0.16),
    steel,
    passives.flatMap(([x, z]) => [[x - 0.14, 0.158, z], [x + 0.14, 0.158, z]] as [number, number, number][]),
    parts,
  );
  // USB socket with its dark mouth.
  box(0.9, 0.36, 0.78, steel, -3.3, 0.28, -0.45, parts);
  box(0.06, 0.18, 0.56, hole, -3.75, 0.28, -0.45, parts);
  // Two push buttons and two electrolytic capacitors.
  [[-2.55, -1.15], [-2.55, 0.95]].forEach(([x, z]) => {
    box(0.42, 0.18, 0.42, steel, x, 0.19, z, parts);
    add(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 20), black, x, 0.32, z, parts);
  });
  [[2.55, -0.55], [2.9, -0.15]].forEach(([x, z]) => {
    add(new THREE.CylinderGeometry(0.19, 0.19, 0.5, 28), steel, x, 0.35, z, parts);
    add(new THREE.CylinderGeometry(0.195, 0.195, 0.32, 28), black, x, 0.3, z, parts);
  });
  // Regulator with legs.
  box(0.6, 0.2, 0.45, black, 2.35, 0.2, -1.2, parts);
  [-0.18, 0, 0.18].forEach((dx) => box(0.07, 0.03, 0.2, steel, 2.35 + dx, 0.12, -0.92, parts));
  const ledMat = new THREE.MeshPhysicalMaterial({ color: '#ff8a55', emissive: '#ff5a1a', emissiveIntensity: 1.5, roughness: 0.2, clearcoat: 1 });
  box(0.2, 0.1, 0.28, ledMat, 2.85, 0.16, 1.1, parts);
  const glow = new THREE.PointLight('#ff6a2a', 1.2, 2.2);
  glow.position.set(2.85, 0.45, 1.1);
  parts.add(glow);

  const module = layer(1.85);
  box(2.45, 0.12, 2.3, black, 0.3, 0.16, -0.05, module);
  box(2.05, 0.34, 1.6, steel, 0.3, 0.39, 0.24, module);
  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.37),
    new THREE.MeshStandardMaterial({ map: keep(moduleLabel()), transparent: true, roughness: 0.7, metalness: 0.2 }),
  );
  print.rotation.x = -Math.PI / 2;
  print.position.set(0.3, 0.562, 0.24);
  module.add(print);
  // Zig-zag antenna and the solder pads down each side of the module.
  for (let i = 0; i < 7; i++) {
    box(0.06, 0.02, 0.42, gold, -0.6 + i * 0.3, 0.23, -0.87, module);
    if (i < 6) box(0.36, 0.02, 0.06, gold, -0.45 + i * 0.3, 0.23, i % 2 ? -0.69 : -1.05, module);
  }
  for (let i = 0; i < 8; i++) [-0.9, 1.5].forEach((x) => box(0.14, 0.04, 0.1, gold, x, 0.23, -0.4 + i * 0.2, module));

  // USB cable running off the table edge.
  const cable = new THREE.CatmullRomCurve3(
    [[-4.2, 0.28, -0.45], [-5, 0.1, -0.45], [-5.8, -0.6, 0.2], [-6.6, -0.62, 1.8], [-9, -0.62, 2.4]].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
  );
  add(new RoundedBoxGeometry(0.75, 0.3, 0.6, 3, 0.1), black, -4.05, 0.28, -0.45, parts);
  add(new THREE.TubeGeometry(cable, 80, 0.11, 12), black, 0, 0, 0, parts);

  // Invisible boxes around each part make clicking forgiving; a ring marks the choice.
  const HOTSPOTS: [string, THREE.Group, [number, number, number], [number, number, number]][] = [
    ['chip', module, [0.3, 0.4, -0.05], [2.45, 0.6, 2.3]],
    ['usb', parts, [-3.5, 0.3, -0.45], [1.5, 0.6, 0.9]],
    ['pins', pins, [0, 0.3, -1.92], [5.8, 0.7, 0.35]],
    ['pins', pins, [0, 0.3, 1.92], [5.8, 0.7, 0.35]],
    ['buttons', parts, [-2.55, 0.25, -1.15], [0.55, 0.45, 0.55]],
    ['buttons', parts, [-2.55, 0.25, 0.95], [0.55, 0.45, 0.55]],
    ['caps', parts, [2.72, 0.4, -0.35], [0.85, 0.65, 0.9]],
    ['led', parts, [2.85, 0.22, 1.1], [0.55, 0.4, 0.6]],
  ];
  const unseen = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const hits = HOTSPOTS.map(([id, group, at, size]) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), unseen);
    mesh.position.set(...at);
    mesh.userData.part = id;
    group.add(mesh);
    return mesh;
  });
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.035, 10, 40).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffb020', depthTest: false, transparent: true }),
  );
  ring.renderOrder = 2;
  ring.visible = false;
  const select = (id: string) => {
    const hit = hits.find((h) => h.userData.part === id);
    if (!hit) return;
    hit.parent!.add(ring);
    ring.position.copy(hit.position).setY(hit.position.y + (hit.geometry as THREE.BoxGeometry).parameters.height / 2 + 0.2);
    ring.userData.size = id === 'chip' ? 4 : id === 'pins' ? 2 : 1.4;
    ring.visible = true;
    if (reduced) frame(performance.now());
  };

  // Drag any way to orbit; a click without dragging picks a part.
  const HOME = { yaw: -0.42, pitch: 0.65, zoom: 1 };
  let { yaw, pitch, zoom } = HOME;
  let dragging = false, moved = 0, lastX = 0, lastY = 0, idleSince = 0, clock = 0, sway = 1;
  const el = renderer.domElement;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const partAt = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(hits)[0]?.object.userData.part as string | undefined;
  };
  const touched = () => {
    // Keep the current angle and stop swaying once the visitor takes over.
    yaw += Math.sin(clock) * 0.22 * sway;
    sway = 0;
    idleSince = performance.now();
  };
  const down = (e: PointerEvent) => {
    touched();
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!dragging) { el.style.cursor = partAt(e) ? 'pointer' : ''; return; }
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    yaw += dx * 0.008;
    pitch = Math.max(0.2, Math.min(1.45, pitch + dy * 0.006));
    lastX = e.clientX; lastY = e.clientY;
    place();
  };
  const up = (e: PointerEvent) => {
    if (dragging && moved < 8) {
      const id = partAt(e);
      if (id) { select(id); onPick(id); }
    }
    dragging = false;
  };
  const cancel = () => { dragging = false; };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', cancel);

  let target = 0, spread = 0, raf = 0, visible = false, last = 0;
  const place = () => {
    // Pull back on narrow screens so the whole board stays in frame.
    const dist = 13.8 * Math.max(1, 1.75 / camera.aspect) * zoom;
    camera.position.set(0, Math.sin(pitch) * dist + 0.35, Math.cos(pitch) * dist);
    camera.lookAt(0, 0.35 + spread * 0.8, 0);
    if (reduced) frame(performance.now());
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    place();
    frame(performance.now());
  };

  function frame(now: number) {
    const t = reduced ? 1.6 : now / 1000;
    // Time-based, so it moves at the same speed on slow and fast screens.
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    spread = reduced ? target : spread + (target - spread) * (1 - Math.exp(-dt * 4.5));
    layers.forEach((l) => { l.g.position.y = l.lift * spread * 0.9; });
    if (sway && !reduced) clock += dt * 0.25;
    else if (!reduced && !dragging && !ring.visible && now - idleSince > 8000) yaw += dt * 0.12;
    rig.rotation.y = yaw + Math.sin(clock) * 0.22 * sway;
    ring.scale.setScalar((ring.userData.size ?? 1) * (1 + Math.sin(t * 4) * 0.07));
    const dist = 13.8 * Math.max(1, 1.75 / camera.aspect) * zoom;
    camera.lookAt(0, 0.35 + spread * 0.8, 0);
    camera.far = dist * 6;
    signals.forEach((p, i) => {
      const total = lengths[i].reduce((a, b) => a + b, 0);
      let d = (t * 0.9 + i * 0.7) % total;
      let s = 0;
      while (s < lengths[i].length - 1 && d > lengths[i][s]) d -= lengths[i][s++];
      p.position.lerpVectors(routes[i][s], routes[i][s + 1], Math.min(1, d / lengths[i][s]));
    });
    ledMat.emissiveIntensity = 1.3 + Math.sin(t * 2.4) * 0.6;
    glow.intensity = ledMat.emissiveIntensity * 0.8;
    renderer.render(scene, camera);
  }

  const loop = (now: number) => {
    frame(now);
    raf = visible ? requestAnimationFrame(loop) : 0;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf && !reduced) raf = requestAnimationFrame(loop);
  });
  io.observe(host);
  resize();

  return {
    setExploded(v: boolean) {
      target = v ? 1 : 0;
      if (reduced) frame(performance.now());
    },
    turn(by: number) {
      touched();
      yaw += by;
      if (reduced) frame(performance.now());
    },
    zoom(factor: number) {
      zoom = Math.max(0.5, Math.min(1.5, zoom * factor));
      place();
    },
    select,
    reset() {
      ({ yaw, pitch, zoom } = HOME);
      clock = 0;
      sway = 1;
      target = 0;
      ring.visible = false;
      place();
      if (reduced) frame(performance.now());
    },
    dispose() {
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      [scene, room].forEach((s) =>
        s.traverse((o) => {
          const mesh = o as THREE.Mesh;
          mesh.geometry?.dispose();
          const m = mesh.material;
          if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
        }),
      );
      textures.forEach((t) => t.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
