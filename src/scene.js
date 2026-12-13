// Cherry & Crema: the 3D layer.
// One three.js scene on one fixed canvas. It draws two things, each pinned to a
// DOM anchor that script.js measures every frame:
//   - a glazed ceramic cup on a saucer, with crema and rising steam
//     (hero anchor, then again for the last two story chapters);
//   - the coffee itself on its way to the cup: cherries, hulled green beans,
//     roasting beans, grounds and a pour stream (story anchor).
// script.js passes the story position t (0 to 6, one unit per chapter).

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const FOV = 30;
const CAM_Z = 10;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, k) => a + (b - a) * k;

// Small seeded random so the bean cluster looks the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A coffee bean: an ellipsoid, flatter on one side, with the S-shaped crease.
export function makeBeanGeometry() {
  const g = new THREE.SphereGeometry(1, 30, 22);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let x = v.x * 0.62;
    let y = v.y * 0.46;
    const z = v.z * 0.86;
    if (y < 0) y *= 0.62;
    const cx = 0.035 * Math.sin(z * 5.5);
    const d = Math.exp(-(((x - cx) / 0.075) ** 2));
    if (v.y < 0.1) y += 0.16 * d * (1 - Math.abs(z) / 0.95);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// Cup profile (height 1). Outer wall up, rim, inner wall down.
const CUP_OUTER = [
  [0, 0], [0.33, 0], [0.365, 0.015], [0.38, 0.06], [0.44, 0.32], [0.5, 0.62],
  [0.545, 0.88], [0.56, 0.975], [0.553, 1.0],
];
const CUP_INNER = [
  [0.532, 1.0], [0.518, 0.965], [0.505, 0.88], [0.462, 0.62], [0.405, 0.34],
  [0.35, 0.13], [0.2, 0.095], [0, 0.09],
];
export function innerRadiusAt(h) {
  const pts = CUP_INNER.slice().reverse(); // bottom to top
  for (let i = 1; i < pts.length; i++) {
    const [r0, y0] = pts[i - 1];
    const [r1, y1] = pts[i];
    if (h <= y1) return lerp(r0, r1, clamp((h - y0) / (y1 - y0)));
  }
  return pts[pts.length - 1][0];
}

export function makeCupGeometries() {
  const prof = [...CUP_OUTER, ...CUP_INNER].map(([r, y]) => new THREE.Vector2(r, y));
  const cup = new THREE.LatheGeometry(prof, 72);
  cup.computeVertexNormals();
  const saucerProf = [
    [0, 0], [0.5, 0], [0.54, 0.012], [0.6, 0.03], [0.82, 0.06], [0.9, 0.1],
    [0.905, 0.112], [0.89, 0.118], [0.8, 0.085], [0.6, 0.058], [0.42, 0.05], [0, 0.05],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const saucer = new THREE.LatheGeometry(saucerProf, 72);
  saucer.computeVertexNormals();
  const handle = new THREE.TorusGeometry(0.19, 0.045, 18, 40, Math.PI * 1.25);
  return { cup, saucer, handle };
}

function cremaTexture(makeCanvas) {
  const c = makeCanvas(512, 512);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 256, 10, 256, 256, 256);
  g.addColorStop(0, '#5a2f17');
  g.addColorStop(0.55, '#7c4524');
  g.addColorStop(0.86, '#a76a3c');
  g.addColorStop(1, '#5b321b');
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  const r = rng(7);
  x.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const rad = 40 + r() * 200;
    const a0 = r() * Math.PI * 2;
    x.strokeStyle = `rgba(214,166,112,${0.05 + r() * 0.1})`;
    x.lineWidth = 2 + r() * 7;
    x.beginPath();
    x.arc(256, 256, rad, a0, a0 + 0.6 + r() * 1.6);
    x.stroke();
  }
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(236,200,150,${0.08 + r() * 0.12})`;
    const a = r() * Math.PI * 2;
    const d = 170 + r() * 80;
    x.beginPath();
    x.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 1 + r() * 3, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function steamTexture(makeCanvas) {
  const c = makeCanvas(128, 256);
  const x = c.getContext('2d');
  const r = rng(11);
  for (let i = 0; i < 26; i++) {
    const cx = 64 + (r() - 0.5) * 40;
    const cy = 30 + r() * 200;
    const rad = 14 + r() * 26;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 256);
  }
  return new THREE.CanvasTexture(c);
}

// Builds every object. Needs no WebGL, so tests can run it in Node with a stub canvas.
export function buildWorld(makeCanvas) {
  const scene = new THREE.Scene();
  const R = rng(2026);

  // Lights: a soft sky, one warm key from the upper left that casts the cup's shadow.
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b4a36, 0.55));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
  key.position.set(-4, 7, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -6;
  key.shadow.radius = 6;
  scene.add(key);
  scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xffe2c0, 0.9);
  rim.position.set(5, 2, -4);
  scene.add(rim);

  // Cup
  const geo = makeCupGeometries();
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: 0xf7f1e8, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08,
    sheen: 0.2, sheenColor: 0xfff3e0,
  });
  const cupGroup = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.42;
  cupGroup.add(tilt);
  const spin = new THREE.Group();
  tilt.add(spin);
  const saucer = new THREE.Mesh(geo.saucer, ceramic);
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  const cup = new THREE.Mesh(geo.cup, ceramic);
  cup.position.y = 0.05;
  cup.castShadow = true;
  cup.receiveShadow = true;
  const handle = new THREE.Mesh(geo.handle, ceramic);
  handle.position.set(0.53, 0.6, 0);
  handle.rotation.z = -Math.PI * 0.62;
  handle.castShadow = true;
  spin.add(saucer, cup, handle);

  const crema = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshPhysicalMaterial({
      map: cremaTexture(makeCanvas), roughness: 0.22, clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    }),
  );
  crema.rotation.x = -Math.PI / 2;
  spin.add(crema);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.ShadowMaterial({ opacity: 0.2 }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.002;
  shadowPlane.receiveShadow = true;
  tilt.add(shadowPlane);

  const steamTex = steamTexture(makeCanvas);
  const steam = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 1.1),
      new THREE.MeshBasicMaterial({
        map: steamTex, transparent: true, depthWrite: false, opacity: 0,
        color: 0xffffff,
      }),
    );
    m.userData = { phase: i / 5, sway: R() * Math.PI * 2, x: (R() - 0.5) * 0.35 };
    cupGroup.add(m);
    steam.push(m);
  }
  scene.add(cupGroup);

  // The coffee on its way: cherries, beans, grounds, stream.
  const flow = new THREE.Group();
  scene.add(flow);
  const dummy = new THREE.Object3D();

  const N_CHERRY = 26;
  const cherries = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 28, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
    N_CHERRY,
  );
  const cherryTone = [0x8e1820, 0xa8232a, 0x7a1420, 0xb8402a, 0x9a1d26, 0x6f8a3a];
  const cherryData = [];
  for (let i = 0; i < N_CHERRY; i++) {
    const home = new THREE.Vector3().randomDirection().multiplyScalar(0.25 + R() * 0.75);
    home.y *= 0.8;
    cherryData.push({ home, phase: R() * 6.28, size: 0.85 + R() * 0.3 });
    cherries.setColorAt(i, new THREE.Color(cherryTone[i % cherryTone.length]));
  }
  cherries.castShadow = true;
  flow.add(cherries);

  const N_BEAN = 42;
  const beanMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.75, clearcoat: 0, clearcoatRoughness: 0.3 });
  const beans = new THREE.InstancedMesh(makeBeanGeometry(), beanMat, N_BEAN);
  const beanData = [];
  for (let i = 0; i < N_BEAN; i++) {
    const home = new THREE.Vector3().randomDirection().multiplyScalar(0.3 + R() * 0.8);
    home.y *= 0.75;
    beanData.push({
      home, phase: R() * 6.28, size: 0.85 + R() * 0.3,
      axis: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
      shade: (R() - 0.5) * 0.12,
    });
    beans.setColorAt(i, new THREE.Color(0xa3a77a));
  }
  beans.castShadow = true;
  flow.add(beans);

  const N_GROUND = 900;
  const grounds = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    N_GROUND,
  );
  const groundData = [];
  for (let i = 0; i < N_GROUND; i++) {
    const a = R() * Math.PI * 2;
    const d = Math.sqrt(R());
    // A shallow cone: the bed of grounds in a filter.
    const bed = new THREE.Vector3(Math.cos(a) * d * 0.62, 0.42 + d * 0.38 + (R() - 0.5) * 0.06, Math.sin(a) * d * 0.62);
    groundData.push({ bed, dir: new THREE.Vector3().randomDirection(), size: 0.012 + R() * 0.018, spin: R() * 6.28 });
    const c = new THREE.Color(0x4a2a1a).offsetHSL(0, 0, (R() - 0.5) * 0.12);
    grounds.setColorAt(i, c);
  }
  flow.add(grounds);

  const stream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.045, 1, 16, 8, true),
    new THREE.MeshPhysicalMaterial({ color: 0x4b2614, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.92 }),
  );
  flow.add(stream);

  let roastAngle = 0;
  let lastTime = 0;
  const tmpColor = new THREE.Color();
  const GREEN = new THREE.Color(0xa3a77a);
  const ROAST = new THREE.Color(0x7a4326);
  const DARK = new THREE.Color(0x3d2317);

  // state: { t, time, heroVis, hero:{x,y,s}|null, flowA:{x,y,s}|null, spin }
  function update(state) {
    const { t, time } = state;
    const dt = Math.min(0.05, Math.max(0, time - lastTime));
    lastTime = time;

    // Cup
    const cupStory = smooth(4.3, 4.9, t);
    const useStory = cupStory > 0.001 && state.flowA;
    const anchor = useStory ? state.flowA : state.hero;
    const w = useStory ? cupStory : state.heroVis;
    cupGroup.visible = Boolean(anchor) && w > 0.01;
    if (cupGroup.visible) {
      const s = anchor.s * 0.44 * (0.55 + 0.45 * w);
      cupGroup.scale.setScalar(s);
      cupGroup.position.set(anchor.x, anchor.y - anchor.s * 0.25 + (1 - w) * anchor.s * 0.2, 0);
      spin.rotation.y = -0.6 + time * 0.12 + state.spin;
      const fill = useStory ? lerp(0.12, 0.84, smooth(4.6, 5.6, t)) : 0.84;
      crema.position.y = 0.05 + fill;
      crema.scale.setScalar(innerRadiusAt(fill) * 0.995);
      crema.visible = fill > 0.13;
      const steamOn = useStory ? smooth(5.2, 5.7, t) : w;
      steam.forEach((m, i) => {
        const k = (time * 0.18 + m.userData.phase) % 1;
        m.position.set(m.userData.x + Math.sin(time * 0.7 + m.userData.sway) * 0.08 * k, 1.05 + k * 1.3, 0.2);
        m.scale.set(1 + k * 0.8, 1 + k * 0.6, 1);
        m.material.opacity = steamOn * Math.sin(k * Math.PI) * 0.75;
        m.rotation.z = Math.sin(time * 0.5 + i) * 0.15;
      });
    }

    // Flow
    flow.visible = Boolean(state.flowA) && t > -0.6 && t < 5.9;
    if (!flow.visible) return;
    const A = state.flowA;
    flow.position.set(A.x, A.y + A.s * 0.1, 0);
    flow.scale.setScalar(A.s * 0.42);
    flow.rotation.y = state.spin * 0.6;

    const wCherry = smooth(-0.6, 0.05, t) * (1 - smooth(0.85, 1.45, t));
    const roast = smooth(1.95, 2.75, t);
    const roastSpeed = 0.15 + roast * (1 - smooth(2.9, 3.2, t)) * 1.6;
    roastAngle += dt * roastSpeed;

    for (let i = 0; i < N_CHERRY; i++) {
      const d = cherryData[i];
      dummy.position.copy(d.home).applyAxisAngle(THREE.Object3D.DEFAULT_UP, time * 0.12);
      dummy.position.y += Math.sin(time * 0.8 + d.phase) * 0.03;
      dummy.scale.set(1, 1, 1.06).multiplyScalar(0.14 * d.size * wCherry);
      dummy.rotation.set(d.phase, time * 0.2, 0);
      dummy.updateMatrix();
      cherries.setMatrixAt(i, dummy.matrix);
    }
    cherries.instanceMatrix.needsUpdate = true;
    cherries.visible = wCherry > 0.001;

    const grow = smooth(0.9, 1.5, t);
    const shrink = 1 - smooth(3.15, 3.85, t);
    const inward = smooth(3.0, 3.8, t);
    const dark = smooth(2.65, 3.1, t);
    beanMat.roughness = lerp(0.78, 0.38, roast);
    beanMat.clearcoat = 0.5 * dark;
    for (let i = 0; i < N_BEAN; i++) {
      const d = beanData[i];
      dummy.position.copy(d.home).multiplyScalar(1 - 0.85 * inward);
      dummy.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, roastAngle + d.phase * 0.02);
      dummy.position.y += Math.sin(time * 0.9 + d.phase) * 0.025 * (1 - roast);
      dummy.quaternion.setFromAxisAngle(d.axis, d.phase + time * (0.3 + roast * 1.2));
      dummy.scale.setScalar(0.12 * d.size * grow * shrink);
      dummy.updateMatrix();
      beans.setMatrixAt(i, dummy.matrix);
      tmpColor.copy(GREEN).lerp(ROAST, roast).lerp(DARK, dark).offsetHSL(0, 0, d.shade);
      beans.setColorAt(i, tmpColor);
    }
    beans.instanceMatrix.needsUpdate = true;
    if (beans.instanceColor) beans.instanceColor.needsUpdate = true;
    beans.visible = grow * shrink > 0.001;

    const gIn = smooth(3.3, 3.85, t);
    const settle = smooth(3.6, 4.25, t);
    const gOut = 1 - smooth(4.45, 5.0, t);
    const gw = gIn * gOut;
    for (let i = 0; i < N_GROUND; i++) {
      const d = groundData[i];
      dummy.position.copy(d.dir).multiplyScalar(0.9 * (1 - settle)).lerp(d.bed, settle);
      dummy.position.y -= (1 - gOut) * 0.3;
      dummy.rotation.set(d.spin, d.spin * 2, 0);
      dummy.scale.setScalar(d.size * gw);
      dummy.updateMatrix();
      grounds.setMatrixAt(i, dummy.matrix);
    }
    grounds.instanceMatrix.needsUpdate = true;
    grounds.visible = gw > 0.001;

    // The stream falls from under the bed of grounds into the cup below.
    const sOn = smooth(4.35, 4.6, t) * (1 - smooth(5.35, 5.65, t));
    stream.visible = sOn > 0.01;
    if (stream.visible) {
      const top = 0.4;
      const bottom = -0.2;
      const len = (top - bottom) * sOn;
      stream.scale.set(1 + Math.sin(time * 9) * 0.08, len, 1 + Math.cos(time * 7) * 0.08);
      stream.position.set(0, top - len / 2, 0);
    }
  }

  return { scene, update, key };
}

// Browser only: renderer, environment and camera around buildWorld.
export function startScene(canvas, { mobile = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const world = buildWorld((w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  world.scene.environment = envTex;
  world.scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);
  let W = 1;
  let H = 1;
  let visH = 1;
  let visW = 1;

  function resize(w, h) {
    W = w;
    H = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    visH = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    visW = visH * camera.aspect;
  }

  // DOM rect (viewport px) to a point and size on the z = 0 plane.
  function toWorld(rect) {
    if (!rect) return null;
    return {
      x: ((rect.left + rect.width / 2) / W - 0.5) * visW,
      y: -((rect.top + rect.height / 2) / H - 0.5) * visH,
      s: (rect.width / H) * visH,
    };
  }

  function render(state) {
    world.update({
      t: state.t,
      time: state.time,
      heroVis: state.heroVis,
      hero: toWorld(state.heroRect),
      flowA: toWorld(state.flowRect),
      spin: state.spin,
    });
    renderer.render(world.scene, camera);
  }

  function dispose() {
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  return { resize, render, dispose };
}
