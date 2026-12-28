// 3D 도로·운전석 (Three.js)
import * as THREE from 'three';
import { LANE } from './judge.js';

let renderer, scene, camera, wheel, cluster, clusterTex, screenMat, screenTex, screenCtx, rig;
const moving = [];
const obstacles = {};
const LOOP = 240;

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
function box(w, h, d, m, x, y, z, parent = scene) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'number' ? mat(m) : m);
  b.position.set(x, y, z); parent.add(b); return b;
}
function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return [c.getContext('2d'), t];
}
function noiseTex(base, amp, repX, repY) {
  const [g, t] = canvasTex(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * amp})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY); return t;
}
function scroller(obj) { scene.add(obj); moving.push(obj); return obj; }

export function initScene(canvas) {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, 1, 0.05, 600);

  const [sg, sky] = canvasTex(4, 256);
  const grad = sg.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4f7fb8'); grad.addColorStop(0.5, '#c9d8e6'); grad.addColorStop(1, '#c9d8e6');
  sg.fillStyle = grad; sg.fillRect(0, 0, 4, 256);
  scene.background = sky;
  scene.fog = new THREE.Fog(0xc4d2df, 80, 280);
  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x4a4a3a, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.8); sun.position.set(-30, 50, 20); scene.add(sun);

  // 도로: 내 차로 중심 x=0, 왼쪽 차로 x=-LANE
  const flat = (w, m, x, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 700), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, -300); scene.add(p); };
  flat(400, mat(0xffffff, { map: noiseTex('#66744a', 0.18, 80, 140) }), 0, -0.05);
  flat(LANE * 2 + 2.4, mat(0xffffff, { map: noiseTex('#3b3e43', 0.16, 3, 230) }), -LANE / 2, 0);
  const white = mat(0xe8e8e0), yellow = mat(0xe3b62f);
  flat(0.14, white, LANE / 2 + 0.2, 0.012);
  flat(0.14, yellow, -LANE * 1.5 - 0.2, 0.012);
  for (let z = 0; z < LOOP; z += 12) scroller(box(0.14, 0.01, 5, white, -LANE / 2, 0.015, -z));
  // 가드레일·중앙분리대
  for (const x of [LANE / 2 + 1.7, -LANE * 1.5 - 1.3]) {
    box(0.08, 0.3, 700, mat(0xb9c0c8, { metalness: 0.6, roughness: 0.4 }), x, 0.65, -300);
    for (let z = 0; z < LOOP; z += 4) scroller(box(0.1, 0.7, 0.1, 0x777f88, x, 0.35, -z));
  }
  // 가로등, 나무, 건물
  for (let z = 0; z < LOOP; z += 40) {
    const g = new THREE.Group();
    box(0.16, 8, 0.16, 0x6d747c, 0, 4, 0, g); box(2, 0.12, 0.2, 0x6d747c, -1, 8, 0, g); box(0.5, 0.15, 0.3, 0xfff4cc, -2, 7.9, 0, g);
    g.position.set(LANE / 2 + 2.6, 0, -z); scroller(g);
  }
  for (let i = 0; i < 90; i++) {
    const g = new THREE.Group();
    box(0.3, 2, 0.3, 0x5a4330, 0, 1, 0, g);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + Math.random(), 1), mat([0x3f6b35, 0x55803c, 0x33592f][i % 3], { flatShading: true }));
    crown.position.y = 3; g.add(crown);
    const left = i % 2;
    g.position.set(left ? -LANE * 2 - 3 - Math.random() * 9 : LANE + 3 + Math.random() * 9, 0, -Math.random() * LOOP); scroller(g);
  }
  for (let i = 0; i < 26; i++) {
    const h = 6 + Math.random() * 22, [wg, wt] = canvasTex(64, 128);
    wg.fillStyle = ['#8d939c', '#a89a8a', '#75808d'][i % 3]; wg.fillRect(0, 0, 64, 128);
    wg.fillStyle = '#2f3d4f'; for (let y = 8; y < 120; y += 14) for (let x = 6; x < 58; x += 13) wg.fillRect(x, y, 8, 9);
    const b = new THREE.Mesh(new THREE.BoxGeometry(8, h, 10), mat(0xffffff, { map: wt }));
    b.position.set((i % 2 ? -1 : 1) * (26 + Math.random() * 25), h / 2, -Math.random() * LOOP); scroller(b);
  }
  buildCockpit();
  buildObstacles();
}

function buildCockpit() {
  rig = new THREE.Group(); scene.add(rig);
  camera.position.set(-0.38, 1.3, 0); rig.add(camera);
  const dash = mat(0x1b1d21, { roughness: 0.65 }), trim = mat(0x0e0f12, { roughness: 0.5 }), metal = mat(0x8f969e, { metalness: 0.8, roughness: 0.3 });
  const b = (w, h, d, m, x, y, z) => box(w, h, d, m, x, y, z, rig);

  b(2.1, 0.22, 0.45, dash, 0, 0.84, -0.95);        // 대시보드
  b(2.1, 0.03, 0.04, metal, 0, 0.9, -0.71);
  b(0.5, 0.05, 0.2, trim, -0.38, 0.96, -0.82);     // 계기판 덮개
  b(1.5, 0.06, 1.0, mat(0x2a3848, { metalness: 0.5, roughness: 0.35 }), 0, 0.72, -1.7); // 보닛
  for (const [x, lean] of [[-1.02, -0.5], [0.98, 0.5]]) { // A필러
    const p = b(0.09, 1.1, 0.09, trim, x, 1.38, -0.85); p.rotation.z = lean; p.rotation.x = 0.35;
  }
  b(2.2, 0.14, 0.2, trim, 0, 1.87, -0.75);         // 지붕선
  b(0.24, 0.08, 0.04, trim, 0.16, 1.64, -0.8);     // 룸미러
  b(0.22, 0.062, 0.01, metal, 0.16, 1.64, -0.775);
  for (const x of [-1.08, 1.04]) { b(0.12, 0.5, 1.6, dash, x, 0.7, -0.2); b(0.2, 0.13, 0.08, trim, x * 1.06, 1.02, -0.86); } // 문·사이드미러
  for (const x of [-0.82, 0.07, 0.72]) for (let i = 0; i < 4; i++) b(0.2, 0.008, 0.012, metal, x, 0.79 + i * 0.022, -0.718); // 송풍구

  // 계기판
  const [cg, ct] = canvasTex(512, 200); cluster = cg; clusterTex = ct;
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.148), new THREE.MeshBasicMaterial({ map: ct, toneMapped: false }));
  cm.position.set(-0.38, 0.925, -0.682); rig.add(cm);
  // 중앙 디스플레이
  [screenCtx, screenTex] = canvasTex(512, 300);
  screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
  b(0.38, 0.23, 0.03, trim, 0.06, 0.94, -0.7);
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.205), screenMat); sm.position.set(0.06, 0.94, -0.683); sm.rotation.y = -0.1; sm.position.z = -0.665; rig.add(sm);

  // 스티어링 휠과 손
  const col = new THREE.Group(); col.position.set(-0.38, 0.69, -0.6); col.rotation.x = -0.35; rig.add(col);
  wheel = new THREE.Group(); col.add(wheel);
  const leather = mat(0x141414, { roughness: 0.55 });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.024, 16, 64), leather));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 32), leather); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  for (const a of [0, Math.PI, -Math.PI / 2]) { const s = box(0.17, 0.035, 0.022, leather, Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0, wheel); s.rotation.z = a; }
  const skin = mat(0xc99a7a, { roughness: 0.8 }), sleeve = mat(0x2c3440);
  for (const side of [-1, 1]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), skin);
    hand.scale.set(0.9, 1.3, 0.9); hand.position.set(side * 0.19, 0.07, 0.02); col.add(hand);
    const from = new THREE.Vector3(side * 0.3, -0.3, 0.25), to = hand.position.clone();
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, from.distanceTo(to), 12), sleeve);
    arm.position.copy(from).lerp(to, 0.5);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); col.add(arm);
  }
}

function buildObstacles() {
  const tire = (g, x, y, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 20), mat(0x111111)); w.rotation.z = Math.PI / 2; w.position.set(x, y, z); g.add(w); };
  const truck = new THREE.Group();
  box(2.3, 2.3, 4.5, 0xeef1f4, 0, 2.05, -2.3, truck); box(2.3, 0.25, 4.5, 0x555b63, 0, 0.8, -2.3, truck);
  box(2.2, 1.9, 1.7, 0x2f6db5, 0, 1.6, -5.6, truck);
  for (const x of [-0.85, 0.85]) { box(0.3, 0.18, 0.05, mat(0xff2a1a, { emissive: 0xff1a00, emissiveIntensity: 1.4 }), x, 0.82, -0.02, truck); for (const z of [-0.8, -5.4]) tire(truck, x * 1.2, 0.45, z); }
  obstacles.truck = truck;

  const person = new THREE.Group();
  const limb = (r, h, c, x, y, rz = 0) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, h, 4, 12), mat(c)); m.position.set(x, y, 0); m.rotation.z = rz; person.add(m); };
  limb(0.09, 0.7, 0x283040, -0.14, 0.45, -0.12); limb(0.09, 0.7, 0x283040, 0.14, 0.45, 0.12);
  limb(0.2, 0.45, 0xc4452f, 0, 1.18); limb(0.06, 0.55, 0xc4452f, -0.3, 1.15, -0.3); limb(0.06, 0.55, 0xc4452f, 0.3, 1.15, 0.3);
  limb(0.14, 0.02, 0xd6a684, 0, 1.68);
  obstacles.person = person;

  const cargo = new THREE.Group();
  [[0, 0.5, 0, 1], [0.7, 0.3, 0.4, 0.6], [-0.65, 0.35, 0.2, 0.7], [0.1, 1.25, 0, 0.5]].forEach(([x, y, z, s], i) => {
    const b = box(s, s, s, 0xa67c45, x, y, z - 0.5, cargo); b.rotation.y = i * 0.6;
  });
  obstacles.cargo = cargo;
  for (const o of Object.values(obstacles)) { o.visible = false; scene.add(o); }
}

// 장애물: gap(m) 앞, enter(0→1) 오른쪽에서 차로로 진입
export function placeObstacle(type, gap, enter) {
  for (const [k, o] of Object.entries(obstacles)) o.visible = k === type;
  if (!type) return;
  const e = 1 - Math.pow(1 - Math.min(1, enter), 2);
  obstacles[type].position.set((1 - e) * (type === 'person' ? 3 : LANE), 0, -gap - 1.8);
}

export function drawDash(kmh, manual, warned) {
  const g = cluster;
  g.fillStyle = '#05080d'; g.fillRect(0, 0, 512, 200);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = 'bold 100px system-ui'; g.fillText(Math.round(kmh), 256, 120);
  g.font = '28px system-ui'; g.fillStyle = '#9ab'; g.fillText('km/h', 256, 165);
  g.strokeStyle = '#4ea1ff'; g.lineWidth = 12; g.beginPath(); g.arc(256, 130, 118, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * kmh / 120)); g.stroke();
  g.fillStyle = manual ? '#ffb02e' : '#4cd39a'; g.fillText(manual ? '수동' : 'AUTO', 70, 100);
  clusterTex.needsUpdate = true;
  const s = screenCtx;
  s.fillStyle = warned ? '#7a1410' : '#0a1522'; s.fillRect(0, 0, 512, 300);
  s.textAlign = 'center'; s.fillStyle = '#fff'; s.font = 'bold 40px system-ui';
  s.fillText(warned ? '⚠ 충돌 위험' : manual ? '수동 운전' : '자율주행 중', 256, 60);
  s.strokeStyle = '#5b7a99'; s.lineWidth = 5;
  for (const x of [190, 322]) { s.beginPath(); s.moveTo(x, 290); s.lineTo(256 + (x - 256) * 0.4, 100); s.stroke(); }
  s.fillStyle = '#4ea1ff'; s.fillRect(231, 210, 50, 75);
  if (warned) { s.fillStyle = '#ffd34d'; s.fillRect(231, 115, 50, 40); }
  screenTex.needsUpdate = true;
}

export function render(dist, x, steer, shake) {
  for (const o of moving) { o.userData.z0 ??= o.position.z; o.position.z = ((o.userData.z0 + dist) % LOOP + LOOP) % LOOP - LOOP + 12; }
  rig.position.set(x + (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0);
  wheel.rotation.z += (-steer * 1.4 - wheel.rotation.z) * 0.2;
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return;
  const size = renderer.getSize(new THREE.Vector2());
  if (size.x !== w || size.y !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 세로 화면에서도 좌우 시야가 확보되도록 시야각 조정
    camera.fov = Math.min(92, Math.max(62, 2 * Math.atan(0.62 / camera.aspect) * 180 / Math.PI));
    camera.rotation.x = -0.14;
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
}
