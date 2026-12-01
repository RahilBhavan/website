// The Proofline test bench in 3D: one specimen card per project, a gantry probe that travels to the
// selected card, and cards that sink into the bench when a filter hides them. Flat Proofline colours
// (no lighting) with ink edges, so the scene reads like the kit's illustration rather than a render.
// Renders only while something is moving; nothing moves on its own once the probe has arrived.
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';

const C = {
  ink: '#142e28',
  shade: '#466357',
  paper: '#f4f5ef',
  paperSide: '#ccd1cb',
  paperEnd: '#b6c2b5',
  citrus: '#dfff5e',
  citrusSide: '#bdd94a',
  white: '#ffffff',
};

type Face = string | Material;
const basic = (c: string) => new MeshBasicMaterial({ color: new Color(c) });

// Box faces in three.js order: +x, -x, +y (top), -y, +z (front), -z.
function box(w: number, h: number, d: number, top: Face, front: string, side: string, edges = true): Object3D {
  const geo = new BoxGeometry(w, h, d);
  const mat = (f: Face) => (typeof f === 'string' ? basic(f) : f);
  const mesh = new Mesh(geo, [basic(side), basic(side), mat(top), basic(side), basic(front), basic(front)]);
  if (!edges) return mesh;
  const g = new Group();
  g.add(mesh, outline(geo));
  return g;
}

function outline(geo: BufferGeometry, color = C.ink) {
  return new LineSegments(new EdgesGeometry(geo), new LineBasicMaterial({ color: new Color(color) }));
}

function cardTexture(n: number, active: boolean) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 176;
  const x = cv.getContext('2d')!;
  x.fillStyle = active ? C.citrus : C.paper;
  x.fillRect(0, 0, cv.width, cv.height);
  x.fillStyle = C.ink;
  x.font = '900 84px Archivo, system-ui, sans-serif';
  x.textBaseline = 'top';
  x.fillText(String(n).padStart(2, '0'), 22, 26);
  // Three ruled lines, like the specimen sheet in the kit illustration.
  x.fillStyle = active ? C.ink : C.shade;
  for (const [y, w] of [[124, 180], [144, 130]] as const) x.fillRect(24, y, w, 8);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface Bench {
  select(i: number, instant?: boolean): void;
  filter(visible: Set<number>): void;
  dispose(): void;
}

export function createBench(
  host: HTMLElement,
  count: number,
  opts: { reduced: boolean; onHover(i: number | null): void; onPick(i: number): void },
): Bench {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

  // Layout of the specimen grid on the bench.
  const cols = 7;
  const rows = Math.ceil(count / cols);
  const pitchX = 1.32;
  const pitchZ = 1.02;
  const benchW = cols * pitchX + 1.4;
  const benchD = rows * pitchZ + 1.6;
  const slot = (i: number) => ({
    x: ((i % cols) - (cols - 1) / 2) * pitchX,
    z: (Math.floor(i / cols) - (rows - 1) / 2) * pitchZ,
  });

  // Bench: shade base, paper plate, two rails.
  const base = box(benchW + 0.5, 0.55, benchD + 0.5, C.shade, C.ink, C.ink);
  base.position.y = -0.48;
  const plate = box(benchW, 0.2, benchD, C.paper, C.paperSide, C.paperEnd);
  plate.position.y = -0.1;
  scene.add(base, plate);
  const railX = benchW / 2 + 0.05;
  for (const s of [-1, 1]) {
    const rail = box(0.22, 0.18, benchD + 0.2, C.shade, C.ink, C.ink);
    rail.position.set(s * railX, 0.09, 0);
    scene.add(rail);
  }

  // Specimen cards.
  const cards: { g: Group; top: MeshBasicMaterial; tex: [CanvasTexture, CanvasTexture]; y: number; ty: number }[] = [];
  const pickables: Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const tex: [CanvasTexture, CanvasTexture] = [cardTexture(i + 1, false), cardTexture(i + 1, true)];
    const top = new MeshBasicMaterial({ map: tex[0] });
    const g = box(1.1, 0.09, 0.76, top, C.paperSide, C.paperEnd) as Group;
    const { x, z } = slot(i);
    g.position.set(x, 0.045, z);
    const mesh = g.children[0] as Mesh;
    mesh.userData.index = i;
    pickables.push(mesh);
    scene.add(g);
    cards.push({ g, top, tex, y: 0.045, ty: 0.045 });
  }

  // Gantry: a bridge that slides along z on the rails, a citrus carriage that slides along x,
  // and a probe that drops onto the selected card. Coupled parts move as one group.
  const beamY = 2.7;
  const bridge = new Group();
  for (const s of [-1, 1]) {
    const post = box(0.3, beamY + 0.2, 0.34, C.ink, C.ink, C.ink, false);
    post.position.set(s * railX, beamY / 2 + 0.1, 0);
    bridge.add(post);
  }
  const beam = box(benchW + 0.4, 0.32, 0.34, C.ink, C.ink, C.ink, false);
  beam.position.y = beamY + 0.1;
  bridge.add(beam);

  const carriage = new Group();
  const head = box(0.9, 0.5, 0.62, C.citrus, C.citrusSide, C.citrusSide);
  head.position.y = beamY - 0.2;
  carriage.add(head);
  const probe = new Group();
  const rodGeo = new CylinderGeometry(0.07, 0.07, 2.1, 16);
  const rod = new Mesh(rodGeo, basic(C.ink));
  rod.position.y = 1.05;
  const tipGeo = new CylinderGeometry(0.2, 0.2, 0.1, 24);
  const tip = new Mesh(tipGeo, [basic(C.citrusSide), basic(C.citrus), basic(C.citrusSide)]);
  tip.add(outline(tipGeo));
  probe.add(rod, tip);
  carriage.add(probe);
  bridge.add(carriage);
  scene.add(bridge);

  const TIP_UP = 0.75;
  const TIP_DOWN = 0.16;
  const state = { x: 0, z: -benchD / 2 - 0.2, tip: TIP_UP, tx: 0, tz: 0, active: -1, yaw: 0, tyaw: 0 };
  probe.position.y = state.tip - 0.05;

  // Camera: a fixed three-quarter view, like the kit's drawing. Mouse drag turns it a little.
  // The frustum is fitted to the bench's outline as seen from the current angle.
  const corners: Vector3[] = [];
  for (const x of [-(benchW / 2 + 0.3), benchW / 2 + 0.3])
    for (const y of [-0.75, beamY + 0.3])
      for (const z of [-(benchD / 2 + 0.3), benchD / 2 + 0.3]) corners.push(new Vector3(x, y, z));
  const tmp = new Vector3();
  let aspect = 1;
  const placeCamera = () => {
    const r = 20;
    const a = -0.55 + state.yaw;
    camera.position.set(Math.sin(a) * r, 13.5, Math.cos(a) * r);
    camera.lookAt(0, 0.9, 0);
    camera.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of corners) {
      tmp.copy(c).applyMatrix4(camera.matrixWorldInverse);
      x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x);
      y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y);
    }
    const pad = 1.04;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let hw = ((x1 - x0) / 2) * pad, hh = ((y1 - y0) / 2) * pad;
    if (hw / hh > aspect) hh = hw / aspect; else hw = hh * aspect;
    camera.left = cx - hw; camera.right = cx + hw;
    camera.top = cy + hh; camera.bottom = cy - hh;
    camera.updateProjectionMatrix();
  };
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aspect = w / h;
    kick();
  };

  // Animation: exponential approach to targets; stop rendering when everything has settled.
  let raf = 0;
  let last = 0;
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const approach = (v: number, t: number, k: number) => (Math.abs(t - v) < 1e-3 ? t : v + (t - v) * k);
  function frame(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    raf = 0;
    const k = opts.reduced ? 1 : 1 - Math.exp(-dt * 7);
    const far = Math.hypot(state.tx - state.x, state.tz - state.z) > 0.03;
    // Lift before travelling, drop once over the card.
    const tipTarget = far ? TIP_UP : TIP_DOWN;
    state.tip = approach(state.tip, tipTarget, opts.reduced ? 1 : 1 - Math.exp(-dt * 10));
    if (state.tip > TIP_UP - 0.08 || opts.reduced) {
      state.x = approach(state.x, state.tx, k);
      state.z = approach(state.z, state.tz, k);
    }
    state.yaw = approach(state.yaw, state.tyaw, opts.reduced ? 1 : 1 - Math.exp(-dt * 10));
    bridge.position.z = state.z;
    carriage.position.x = state.x;
    probe.position.y = state.tip - 0.05;
    let moving = state.x !== state.tx || state.z !== state.tz || state.tip !== tipTarget || state.yaw !== state.tyaw;
    for (const c of cards) {
      c.y = approach(c.y, c.ty, k);
      c.g.position.y = c.y;
      if (c.y !== c.ty) moving = true;
    }
    placeCamera();
    renderer.render(scene, camera);
    if (moving) kick();
    else last = 0;
  }

  // Pointer: hover previews a card, click picks it, mouse drag turns the bench.
  const ray = new Raycaster();
  const ndc = new Vector2();
  let drag: { x: number; yaw: number; moved: boolean } | null = null;
  const hit = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const found = ray.intersectObjects(pickables.filter((m) => cards[m.userData.index].ty > 0), false)[0];
    return found ? (found.object.userData.index as number) : null;
  };
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') drag = { x: e.clientX, yaw: state.tyaw, moved: false };
  });
  el.addEventListener('pointermove', (e) => {
    if (drag && e.buttons) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4) drag.moved = true;
      state.tyaw = Math.max(-0.5, Math.min(0.5, drag.yaw + dx / 300));
      kick();
      return;
    }
    const i = hit(e);
    el.style.cursor = i === null ? 'grab' : 'pointer';
    opts.onHover(i);
  });
  el.addEventListener('pointerleave', () => opts.onHover(null));
  el.addEventListener('pointerup', (e) => {
    const moved = drag?.moved;
    drag = null;
    if (moved) return;
    const i = hit(e);
    if (i !== null) opts.onPick(i);
  });

  const ro = new ResizeObserver(fit);
  ro.observe(host);
  fit();

  return {
    select(i, instant = false) {
      if (i === state.active || i < 0 || i >= count) return;
      if (state.active >= 0) {
        const prev = cards[state.active];
        prev.top.map = prev.tex[0];
        if (prev.ty > 0) prev.ty = 0.045;
      }
      const c = cards[i];
      c.top.map = c.tex[1];
      c.ty = 0.12;
      state.active = i;
      const { x, z } = slot(i);
      state.tx = x;
      state.tz = z;
      if (instant) {
        state.x = x;
        state.z = z;
        state.tip = TIP_DOWN;
      }
      kick();
    },
    filter(visible) {
      cards.forEach((c, i) => {
        c.ty = visible.has(i) ? (i === state.active ? 0.12 : 0.045) : -0.16;
      });
      kick();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      el.remove();
    },
  };
}
