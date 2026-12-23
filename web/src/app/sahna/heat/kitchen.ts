import * as THREE from 'three';
import { COLS, METAL_COLS, convect, stepRod, type Grip } from './physics';
import type { Fx, V3 } from '../engine';
import { Dots, NOISE, Streaks, box, canvasTex, glass, heatColor, lathe, mesh, rnd, std, wood } from '../gfx';

/* Түнгі ас үй. Өлшем бірлігі шамамен 15 см; үстел беті y = 0. */
export const K = new THREE.Vector3(2.3, 0.42, 0.2);   // шәйнектің түбі
const R = 1.08, H = 1.22, WY = 0.16;                    // судың радиусы, биіктігі, түбі
const TOP = 2.74;                                       // тұтқаның биіктігі (шәйнектен)
export const THERMOS = new THREE.Vector3(5.6, 0, 0.5);
const RAD_X = -4.7;

export function buildKitchen() {
  const g = new THREE.Group();
  const lampC = '#ffc27a';
  // ── қабырға, терезе ойығы
  const wall = new THREE.Shape([[-13, -5.2], [13, -5.2], [13, 8.4], [-13, 8.4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = new THREE.Path([[-7, 0.3], [-7, 5.6], [-2.4, 5.6], [-2.4, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))); wall.holes.push(hole);
  const wallM = mesh(new THREE.ExtrudeGeometry(wall, { depth: 0.5, bevelEnabled: false }), std('#2c5560', 0.92), 0, 0, -3.5); wallM.castShadow = false; g.add(wallM);
  const tile = canvasTex(256, 256, (c) => { c.fillStyle = '#0f2c35'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { const l = 30 + rnd() * 7; c.fillStyle = `hsl(188 34% ${l}%)`; c.beginPath(); c.roundRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58, 7); c.fill(); } }, 5, 1.6);
  const tiles = mesh(new THREE.PlaneGeometry(10.6, 3.3), std('#ffffff', 0.28, 0.05, { map: tile }), 4.7, 1.65, -2.98); tiles.castShadow = false; g.add(tiles);
  g.add(box(10.6, 0.12, 0.2, std('#d8b48a', 0.6), 4.7, 3.36, -2.95));
  // еден
  const floor = mesh(new THREE.PlaneGeometry(26, 14), std('#ffffff', 0.55, 0, { map: wood('#6b4a35', '#2a1a10', 5, 3) }), 0, -5.2, 3); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; g.add(floor);
  // терезе жақтауы
  const fr = std('#efe6d8', 0.5);
  g.add(box(4.9, 0.22, 0.42, fr, -4.7, 5.62, -3.05), box(0.22, 5.4, 0.42, fr, -7.05, 2.95, -3.05), box(0.22, 5.4, 0.42, fr, -2.35, 2.95, -3.05), box(0.12, 5.2, 0.16, fr, -4.7, 2.95, -3.1), box(4.6, 0.12, 0.16, fr, -4.7, 3.6, -3.1), box(5.4, 0.16, 1, fr, -4.7, 0.24, -2.75));
  // перде
  const curt = (x: number, w: number) => { const p = new THREE.PlaneGeometry(w, 6.3, 40, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 9) * 0.13); p.computeVertexNormals(); g.add(mesh(p, std('#d9774a', 0.95, 0, { side: THREE.DoubleSide }), x, 2.95, -2.55)); };
  curt(-7.75, 1.5); curt(-1.75, 1.4); const rod = mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.4), std('#caa36a', 0.3, 0.8), -4.75, 6.15, -2.55); rod.rotation.z = Math.PI / 2; g.add(rod);
  // ── терезенің сырты: аспан, ай, алыстағы үйлер
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${NOISE} varying vec2 v;void main(){vec3 c=mix(vec3(.10,.15,.33),vec3(.012,.02,.075),smoothstep(.3,.85,v.y));vec2 q=v*vec2(230.,128.);vec2 i=floor(q);float r=h31(vec3(i,3.));vec2 o=vec2(h31(vec3(i,5.)),h31(vec3(i,9.)))*.6+.2;float s=smoothstep(.13,.0,length(fract(q)-o))*step(.86,r)*(r-.8)*6.;gl_FragColor=vec4(c+s,1.);}` })); sky.position.set(-6, 9, -30); g.add(sky);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.25, 48, 32), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 p,n;void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${NOISE} varying vec3 p,n;void main(){float f=fbm(p*1.7);float s=smoothstep(-.1,.75,dot(normalize(n),normalize(vec3(.6,.35,.75))));gl_FragColor=vec4(vec3(1.05,1.02,.9)*(.72+.5*smoothstep(.35,.6,f))*(.12+s*1.15),1.);}` })); moon.position.set(-10.5, 9.4, -26); g.add(moon);
  const hill = (z: number, y: number, c: string, s: number) => { const sh = new THREE.Shape(); sh.moveTo(-34, -14); for (let x = -34; x <= 34; x += 1) sh.lineTo(x, y + Math.sin(x * 0.21 + s) * 1.5 + Math.sin(x * 0.53 + s * 2) * 0.6); sh.lineTo(34, -14); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: c })); m.position.set(-6, 0, z); g.add(m); };
  hill(-24, 2.2, '#16264d', 1); hill(-20, 0.6, '#0e1a38', 4);
  for (let i = 0; i < 26; i++) { const x = -19 + rnd() * 24, w = 0.7 + rnd() * 0.9, h = 0.8 + rnd() * 2.6; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), new THREE.MeshBasicMaterial({ color: '#0a1228' })); b.position.set(x, -0.8 + h / 2, -17 + rnd()); g.add(b); for (let k = 0; k < 4; k++) if (rnd() > 0.45) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.17), new THREE.MeshBasicMaterial({ color: rnd() > 0.3 ? '#ffca70' : '#ffe9bd' })); q.position.set(x + (rnd() - 0.5) * w * 0.7, -0.6 + rnd() * h * 0.9, -16 + 0.9); if (q.position.y < h - 0.9) g.add(q); } }
  // ── үстел, пеш
  const front = std('#e9dfcf', 0.6), knob = std('#c69a5b', 0.25, 0.9);
  g.add(box(10.6, 0.28, 4.2, std('#ffffff', 0.45, 0, { map: wood('#b98455', '#5c3518', 3, 1) }), 4.7, -0.14, -1), box(10.4, 4.7, 3.7, front, 4.7, -2.6, -1.15));
  for (const [x, w] of [[0.95, 2.3], [6.1, 2.4], [8.6, 2.4]]) { g.add(box(w, 4, 0.1, std('#f3eadb', 0.55), x, -2.6, 0.74)); const h = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1), knob, x + w / 2 - 0.28, -1.5, 0.88); g.add(h); }
  g.add(box(2.5, 3.6, 0.12, std('#17191d', 0.25, 0.3), 3.5, -2.6, 0.75), box(2.1, 1.9, 0.06, std('#0b0c0f', 0.08, 0.4), 3.5, -2.9, 0.82), box(2.1, 0.08, 0.12, knob, 3.5, -1.65, 0.9));
  for (let i = 0; i < 4; i++) { const k = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 24), std('#d8dade', 0.3, 0.9), 2.75 + i * 0.5, -1.15, 0.86); k.rotation.x = Math.PI / 2; g.add(k); }
  g.add(box(4.6, 0.08, 3.1, std('#101216', 0.12, 0.5), 3.2, 0.04, -0.3));
  const iron = std('#26282d', 0.55, 0.6);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, b = box(0.95, 0.07, 0.09, iron, K.x + Math.cos(a) * 0.85, 0.36, K.z + Math.sin(a) * 0.85); b.rotation.y = -a; g.add(b); const f = box(0.08, 0.3, 0.09, iron, K.x + Math.cos(a) * 1.3, 0.2, K.z + Math.sin(a) * 1.3); g.add(f); }
  g.add(mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.14, 40), iron, K.x, 0.15, K.z));
  // ── от
  const flameU = { t: { value: 0 }, f: { value: 0.6 } };
  const flameM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: flameU,
    vertexShader: `${NOISE} uniform float t,f;attribute float s;varying float y;void main(){y=uv.y;vec3 p=position;vec4 w=instanceMatrix*vec4(p*vec3(1.,.55+f*.75,1.),1.);float q=n3(vec3(w.x*3.,w.z*3.+y*1.5-t*4.,t*2.))-.5;w.xz+=q*.13*y;vec2 o=w.xz;w.xz+=normalize(o+.0001)*y*y*.24*f;gl_Position=projectionMatrix*modelViewMatrix*w;}`,
    fragmentShader: 'uniform float f;varying float y;void main(){vec3 c=mix(vec3(.12,.35,1.6),vec3(.25,.75,1.9),y);c=mix(c,vec3(1.7,.62,.18),smoothstep(.62,1.,y)*.75);gl_FragColor=vec4(c,(1.-y*.85)*(.26+.3*f));}' });
  const cone = new THREE.ConeGeometry(0.1, 0.42, 12, 6, true); cone.translate(0, 0.21, 0);
  const flame = new THREE.InstancedMesh(cone, flameM, 22), o = new THREE.Object3D(); for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; o.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); o.updateMatrix(); flame.setMatrixAt(i, o.matrix); } flame.position.set(K.x, 0.17, K.z); flame.frustumCulled = false; g.add(flame);
  const fire = new THREE.PointLight('#5a8cff', 5, 7, 1.8); fire.position.set(K.x, 0.3, K.z + 1.3); g.add(fire);
  // ── шәйнек
  const ket = new THREE.Group(); ket.position.copy(K); g.add(ket);
  const steel = std('#d5d9de', 0.2, 1), chrome = std('#e8ebef', 0.12, 1);
  ket.add(mesh(lathe([[0, 0], [1.1, 0], [1.2, 0.05], [1.21, 0.16], [1.14, 0.19]]), steel));
  const water = mesh(lathe([[0, WY], [R, WY], [R + 0.06, WY + 0.4], [R + 0.03, WY + 0.85], [R - 0.12, WY + H], [0, WY + H]]), new THREE.MeshPhysicalMaterial({ color: '#4aa8e8', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false }), 0, 0, 0, false); water.renderOrder = 2; ket.add(water);
  const surf = mesh(new THREE.CircleGeometry(R - 0.12, 48), new THREE.MeshStandardMaterial({ color: '#9fdcff', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, depthWrite: false }), 0, WY + H, 0, false); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 2; ket.add(surf);
  const body = mesh(lathe([[1.13, 0.18], [1.2, 0.5], [1.21, 0.8], [1.13, 1.2], [0.95, 1.55], [0.74, 1.74]], 96), glass('#cfe6ff', 0.75), 0, 0, 0, false); body.renderOrder = 5; ket.add(body);
  ket.add(mesh(lathe([[0.78, 1.7], [0.8, 1.78], [0.72, 1.86], [0.4, 1.96], [0.14, 2]]), steel), mesh(new THREE.SphereGeometry(0.13, 24, 16), std('#7a4524', 0.45), 0, 2.1, 0));
  const spout = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(1.05, 0.75, 0), new THREE.Vector3(1.45, 1, 0), new THREE.Vector3(1.62, 1.45, 0), new THREE.Vector3(1.86, 1.72, 0)]), 40, 0.15, 24), chrome); ket.add(spout);
  const fadeSteel = std('#d5d9de', 0.2, 1, { transparent: true }), gripM = std('#ffffff', 0.5, 0, { map: wood('#8a5026', '#3a1c0a', 1, 1), transparent: true });
  const V = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  for (const s of [-1, 1]) { ket.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 1.0, 1.42), V(s * 1.22, 1.75), V(s * 1.27, 2.35), V(s * 1.18, 2.64), V(s * 0.96, TOP), V(s * 0.55, TOP)], false, 'centripetal'), 70, 0.075, 18), fadeSteel)); const c = mesh(new THREE.SphereGeometry(0.12, 20, 14), chrome, s * 1.02, 1.42, 0); ket.add(c); }
  const grip = mesh(new THREE.CapsuleGeometry(0.15, 0.9, 10, 28), gripM, 0, TOP, 0); grip.rotation.z = Math.PI / 2; ket.add(grip);

  // ── тұтқаның іші: бөлшектер (сол жағы болат, оң жағы — таңдалған материал)
  const SP = 0.04, ROWS: [number, number][] = []; for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (y * y + z * z <= 10) ROWS.push([y * SP, z * SP]);
  const N = COLS * ROWS.length, atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1, transparent: true, emissive: '#ffffff', emissiveIntensity: 0 }), N);
  const phase = Array.from({ length: N * 3 }, () => rnd() * 6.28), jit = Array.from({ length: N * 3 }, () => rnd() - 0.5), rod1 = new Float32Array(COLS), col = new THREE.Color();
  atoms.frustumCulled = false; atoms.position.set(0, TOP, 0); atoms.setColorAt(0, col); ket.add(atoms);
  let gripKind: Grip = 'wood', micro = 0, acc = 0;
  const X = (i: number) => -(COLS - 0.5 - i) * SP; // соңғы баған — тұтқаның дәл ортасы

  // ── судағы ағын, бояу, көпіршік, бу
  const NF = 520, flow = new Streaks(NF, 0.014), fp = Array.from({ length: NF }, () => ({ r: Math.sqrt(rnd()) * 0.98, y: rnd(), a: rnd() * 6.28, t: rnd() * 0.5 })); flow.m.position.set(0, WY, 0); flow.m.renderOrder = 3; ket.add(flow.m);
  const ND = 900, dye = new Dots(ND, false, 0.7), dp = Array.from({ length: ND }, () => ({ r: 0, y: 0, a: 0, b: 0 })); let dyeOn = 0, stream = 1, streamK = 1; dye.obj.position.set(0, WY, 0); dye.obj.renderOrder = 4; dye.col.forEach((_, i) => { dye.col[i] = [0.78, 0.12, 0.95][i % 3]; }); ket.add(dye.obj);
  const NB = 46, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: '#e8f7ff', transparent: true, opacity: 0.55, roughness: 0, depthWrite: false }), NB), bp = Array.from({ length: NB }, () => ({ r: rnd() * 0.85, a: rnd() * 6.28, y: rnd(), s: 0.014 + rnd() * 0.03 })); bub.position.y = WY; bub.renderOrder = 3; bub.frustumCulled = false; ket.add(bub);
  const NS = 70, steam = new Dots(NS, false, 1), sp = Array.from({ length: NS }, (_, i) => ({ l: i / NS, a: rnd() * 6.28 })); steam.obj.renderOrder = 6; ket.add(steam.obj);

  // ── сөре, ыдыстар, шам
  g.add(box(4.6, 0.12, 0.9, std('#ffffff', 0.5, 0, { map: wood('#b98455', '#5c3518') }), 6.6, 4.9, -2.55));
  [['#e0683c', 0.34, 0.9], ['#f1c46a', 0.3, 0.7], ['#7fb7a4', 0.36, 1.05], ['#efe6d8', 0.32, 0.8], ['#c94f3a', 0.28, 0.6]].forEach(([c, r, h], i) => { const x = 4.8 + i * 0.86; g.add(mesh(new THREE.CylinderGeometry(+r, +r, +h, 32), std(String(c), 0.35), x, 4.96 + +h / 2, -2.55), mesh(new THREE.CylinderGeometry(+r * 0.9, +r * 0.9, 0.1, 32), std('#b98455', 0.6), x, 5.01 + +h, -2.55)); });
  for (let i = 0; i < 3; i++) { const p = mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), knob, 5 + i * 1.1, 4.7, -2.5); g.add(p); g.add(box(0.07, 1, 0.05, std('#8a5026', 0.6), 5 + i * 1.1, 4.18, -2.5)); const e = mesh(new THREE.SphereGeometry(0.22, 20, 12), std(['#caa36a', '#d5d9de', '#b9713c'][i], 0.3, 0.9), 5 + i * 1.1, 3.62, -2.5); e.scale.set(1, 1.25, 0.25); g.add(e); }
  const lamp = new THREE.Group(); lamp.position.set(2.6, 6.2, 0.4); lamp.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.6), std('#111', 0.6), 0, 1.6, 0, false), mesh(lathe([[0.16, 0.42], [0.3, 0.36], [0.95, -0.1], [1, -0.16]]), std('#c8553a', 0.4, 0.2, { side: THREE.DoubleSide }), 0, 0, 0, false), mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(lampC).multiplyScalar(2.2) }), 0, -0.02, 0, false)); g.add(lamp);
  const spot = new THREE.SpotLight(lampC, 120, 22, 1.05, 0.75, 1.9); spot.position.set(2.6, 6, 1); spot.target.position.set(2.2, -1, 0.3); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.radius = 6; spot.shadow.bias = -0.0006; g.add(spot, spot.target);
  const warm = new THREE.PointLight(lampC, 30, 16, 1.7); warm.position.set(3.4, 4.6, 3.4); g.add(warm);
  const night = new THREE.DirectionalLight('#7fa4ff', 0.9); night.position.set(-9, 7, -4); night.target.position.set(0, -2, 3); g.add(night, night.target);
  const blue = new THREE.PointLight('#5f86ff', 22, 14, 1.6); blue.position.set(-4.7, 2.6, 0.2); g.add(blue);
  // терезе алдындағы гүл
  g.add(mesh(lathe([[0, 0], [0.28, 0], [0.38, 0.55], [0.34, 0.57]]), std('#d9774a', 0.8), -3.2, 0.32, -2.6)); for (let i = 0; i < 16; i++) { const l = mesh(new THREE.SphereGeometry(0.2, 12, 8), std(i % 2 ? '#3f8a5c' : '#59a870', 0.7), -3.2, 1.1, -2.6), a = rnd() * 6.28, u = rnd(); l.scale.set(0.35, 1.7 + rnd(), 0.14); l.position.x += Math.cos(a) * 0.3 * u; l.position.z += Math.sin(a) * 0.2 * u; l.position.y += rnd() * 0.35; l.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.8 * u); g.add(l); }

  // ── радиатор мен бөлме ауасы
  const rad = new THREE.Group(), rm = std('#f4f1ea', 0.35, 0.1, { emissive: '#ff5a1c', emissiveIntensity: 0 }); for (let i = 0; i < 12; i++) { const b = mesh(new THREE.CapsuleGeometry(0.13, 2.1, 6, 14), rm, (i - 5.5) * 0.33, 0, 0); b.scale.z = 1.5; rad.add(b); } rad.add(box(3.9, 0.16, 0.2, rm, 0, 0.95, 0), box(3.9, 0.16, 0.2, rm, 0, -0.95, 0)); rad.position.set(RAD_X, -2.6, -2.6); g.add(rad);
  const NA = 620, air = new Streaks(NA, 0.032), ap = Array.from({ length: NA }, () => ({ x: rnd(), y: rnd(), z: rnd(), t: rnd() * 0.4 })); air.m.renderOrder = 6; g.add(air.m); let radUp = false, radY = -2.6;

  // ── термос: қимасы көрініп тұрады
  const th = new THREE.Group(); th.position.copy(THERMOS); th.rotation.y = 0.15; g.add(th);
  const from = Math.PI * 0.32, len = Math.PI * 1.36; // мұғалімге қараған жағы ашық
  const cut = (pts: [number, number][], m: THREE.Material) => { const x = mesh(lathe(pts, 72, from, len), m); m.side = THREE.DoubleSide; th.add(x); return x; };
  cut([[0, 0.02], [0.72, 0.02], [0.78, 0.1], [0.78, 2.5], [0.6, 2.78], [0.46, 2.84]], std('#b5402c', 0.35, 0.35));
  const silver = std('#f4f7fb', 0.3, 0.75, { emissive: '#9fc4ff', emissiveIntensity: 0 }); cut([[0, 0.24], [0.44, 0.24], [0.54, 0.36], [0.54, 2.42], [0.42, 2.72], [0.42, 2.84]], silver);
  const vacM = new THREE.MeshBasicMaterial({ color: '#6fb1ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (const a of [from, from + len]) { const s = new THREE.Shape([[0.56, 0.3], [0.76, 0.1], [0.76, 2.48], [0.56, 2.7]].map(([x, y]) => new THREE.Vector2(x, y))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), vacM); m.rotation.y = a - Math.PI / 2; m.renderOrder = 4; th.add(m); }
  const tea = std('#c4501a', 0.15, 0, { emissive: '#ff6a1c', emissiveIntensity: 0.22 }); th.add(mesh(new THREE.CylinderGeometry(0.5, 0.45, 1.95, 48), tea, 0, 1.24, 0));
  const cork = std('#d9a868', 0.85, 0, { emissive: '#ffb347', emissiveIntensity: 0 }); th.add(mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.62, 40), cork, 0, 2.78, 0));
  const shell = mesh(lathe([[0, 0.01], [0.73, 0.01], [0.795, 0.1], [0.795, 2.5], [0.61, 2.8], [0.47, 2.85]], 72), std('#b5402c', 0.35, 0.35, { transparent: true })); th.add(shell);
  // кесе
  const cup = mesh(lathe([[0, 0], [0.3, 0], [0.46, 0.2], [0.5, 0.6], [0.46, 0.6], [0.42, 0.22], [0, 0.08]]), std('#efe6d8', 0.35, 0, { side: THREE.DoubleSide }), 6.9, 0, 0.9); g.add(cup);

  let fl = 0.6, part: '' | 'vac' | 'silver' | 'cork' = '';
  const tmp = new THREE.Vector3();
  return {
    group: g, dots: [dye, steam], bg: '#050a1a', env: 0.22, shadows: 'once' as const, minY: -4.6, door: [[-4.9, 3.3, -5], [-9.5, 8.4, -26]] as [V3, V3], // терезеден шығып, айға қарай
    anchors: {
      handle: tmp.clone().set(K.x - 1.2, K.y + 2.5, K.z), waterTop: new THREE.Vector3(K.x - 0.6, K.y + 0.8, K.z + 0.9), flame: new THREE.Vector3(K.x + 0.75, 0.32, K.z + 0.7),
      metal: new THREE.Vector3(K.x - 0.78, K.y + TOP + 0.16, K.z), palm: new THREE.Vector3(K.x - 0.08, K.y + TOP + 0.16, K.z),
      up: new THREE.Vector3(K.x, K.y + 1.05, K.z), down: new THREE.Vector3(K.x + 0.98, K.y + 0.75, K.z),
      radiator: new THREE.Vector3(RAD_X, -1.4, -2.3), vac: new THREE.Vector3(THERMOS.x + 0.66, 1.0, THERMOS.z + 0.2), silver: new THREE.Vector3(THERMOS.x + 0.5, 1.9, THERMOS.z + 0.25), cork: new THREE.Vector3(THERMOS.x + 0.2, 2.95, THERMOS.z + 0.35),
    } as Record<string, THREE.Vector3>,
    setFlame(v: number) { fl = v; }, flame: () => fl, grip: () => gripKind, setGrip(k: Grip) { gripKind = k; rod1.fill(0); }, resetRod() { rod1.fill(0); }, tip: () => rod1[COLS - 1],
    dropDye() { dyeOn = 1; dp.forEach((p) => { p.r = 0.45 + rnd() * 0.12; p.y = 0.02 + rnd() * 0.05; p.a = rnd() * 0.7 + 1.2; p.b = 0.6 + rnd() * 0.4; }); }, clearDye() { dyeOn = 0; }, /** ағын сызықтары: болжамға дейін жасырылады */ streaks(on: boolean) { stream = on ? 1 : 0; if (!on) streamK = 0; },
    setRadiator(up: boolean) { radUp = up; ap.forEach((p) => { p.t *= 0.5; }); }, setPart(p: typeof part) { part = p; },
    /** f — қай көрініс: бөлшек, ағын, ауа қаншалықты көрінеді (0…1) */
    update(t: number, dt: number, f: Fx) {
      flameU.t.value = t; flameU.f.value = fl; fire.intensity = (1.5 + fl * 4) * (0.93 + 0.07 * Math.sin(t * 17));
      // бөлшектер
      micro = f.micro; fadeSteel.opacity = 1 - micro * 0.72; gripM.opacity = 1 - micro * 0.76; fadeSteel.depthWrite = gripM.depthWrite = micro < 0.4; atoms.visible = micro > 0.02;
      if (atoms.visible) {
        acc = Math.min(acc + dt * 360, 24); while (acc >= 1) { stepRod(rod1, gripKind, 0.45 + fl * 0.55); acc--; }
        (atoms.material as THREE.MeshStandardMaterial).opacity = micro; let i = 0;
        for (let c = 0; c < COLS; c++) { const T = rod1[c], isWood = c >= METAL_COLS && gripKind === 'wood', A = 0.0022 + Math.sqrt(Math.max(0, T)) * 0.0105, w = 9 + T * 16; heatColor(T, col); const j = isWood ? 0.024 : 0;
          for (const [y, z] of ROWS) { const q = i * 3; o.position.set(X(c) + jit[q] * j + Math.sin(t * w + phase[q]) * A, y + jit[q + 1] * j + Math.sin(t * w * 1.1 + phase[q + 1]) * A, z + jit[q + 2] * j + Math.sin(t * w * 0.93 + phase[q + 2]) * A); const s = isWood ? 0.0125 + jit[q] * 0.004 : 0.0158; o.scale.setScalar(s); o.rotation.set(0, 0, 0); o.updateMatrix(); atoms.setMatrixAt(i, o.matrix); atoms.setColorAt(i, col); i++; } }
        atoms.instanceMatrix.needsUpdate = true; atoms.instanceColor!.needsUpdate = true;
      }
      // су ағыны
      const sp0 = 0.1 + fl * 0.52; streamK += (stream - streamK) * Math.min(1, dt * 1.5); flow.mat.opacity = f.flow * 0.95 * streamK; flow.m.visible = f.flow * streamK > 0.02;
      if (flow.m.visible) { fp.forEach((p, i) => { const [vr, vy] = convect(p.r, p.y); p.r = Math.min(0.985, Math.max(0.01, p.r + vr * sp0 * dt)); p.y = Math.min(0.985, Math.max(0.015, p.y + vy * sp0 * dt)); p.t += dt * ((p.y < 0.14 ? 1.5 * (1 - p.t) : 0) - (p.y > 0.86 ? 1.1 * p.t : 0.05 * p.t)) * (0.4 + fl); const x = p.r * R, c = Math.cos(p.a), s = Math.sin(p.a); flow.set(i, x * c, p.y * H, x * s, vr * c, vy, vr * s, 0.06 + p.t * 0.95, 5 + fl * 3); }); flow.flush(); }
      dye.obj.visible = dyeOn > 0 && f.flow > 0.02;
      if (dye.obj.visible) { dp.forEach((p, i) => { const [vr, vy] = convect(p.r, p.y); const n = Math.sqrt(dt) * 0.018; p.r = Math.min(0.98, Math.max(0.01, p.r + vr * sp0 * dt + (Math.random() - 0.5) * n)); p.y = Math.min(0.98, Math.max(0.01, p.y + vy * sp0 * dt + (Math.random() - 0.5) * n)); p.a += (Math.random() - 0.5) * n * 3; dye.pos[i * 3] = p.r * R * Math.cos(p.a); dye.pos[i * 3 + 1] = p.y * H; dye.pos[i * 3 + 2] = p.r * R * Math.sin(p.a); dye.size[i] = 0.075; dye.alpha[i] = 0.5 * p.b * f.flow; }); dye.flush(); }
      const boil = Math.max(0, fl - 0.45) * 1.8; bub.visible = boil > 0;
      if (bub.visible) { bp.forEach((p, i) => { p.y += dt * (0.35 + p.s * 16); if (p.y > 1) { p.y = 0; p.r = Math.random() * 0.85; p.a = Math.random() * 6.28; } const s = p.s * (0.5 + p.y) * (i / NB < boil ? 1 : 0.0001); o.position.set(p.r * R * Math.cos(p.a) + Math.sin(t * 5 + i) * 0.02, p.y * H, p.r * R * Math.sin(p.a)); o.scale.setScalar(s); o.updateMatrix(); bub.setMatrixAt(i, o.matrix); }); bub.instanceMatrix.needsUpdate = true; }
      sp.forEach((p, i) => { p.l += dt * (0.12 + fl * 0.22); if (p.l > 1) { p.l -= 1; p.a = Math.random() * 6.28; } const l = p.l; steam.pos[i * 3] = 1.9 + l * 0.9 + Math.sin(p.a + l * 5 + t * 0.6) * 0.16 * l; steam.pos[i * 3 + 1] = 1.8 + l * 2.5; steam.pos[i * 3 + 2] = Math.cos(p.a + l * 4) * 0.2 * l; steam.size[i] = 0.16 + l * 1.15; steam.alpha[i] = Math.sin(Math.PI * Math.min(1, l * 1.02)) * (0.02 + fl * 0.1); }); steam.flush();
      // бөлме ауасы
      radY += ((radUp ? 6.9 : -2.6) - radY) * Math.min(1, dt * 2.4); rad.position.y = radY; rm.emissiveIntensity = f.air * (0.32 + 0.05 * Math.sin(t * 2)); air.m.visible = f.air > 0.02; air.mat.opacity = f.air * 0.8;
      if (air.m.visible) { ap.forEach((p, i) => {
        let vx: number, vy: number;
        if (!radUp) { vy = Math.cos(Math.PI * p.x) * Math.sin(Math.PI * p.y); vx = -Math.sin(Math.PI * p.x) * Math.cos(Math.PI * p.y); p.t += dt * ((p.x < 0.3 && p.y < 0.4 ? 1.6 * (1 - p.t) : 0) - 0.13 * p.t - (p.x > 0.7 ? 0.35 * p.t : 0)); }
        else { const up = p.y > 0.76, q = (p.y - 0.76) / 0.24; vy = up ? 0.22 * Math.cos(Math.PI * p.x) * Math.sin(Math.PI * q) : 0.012 * Math.sin(t + i); vx = up ? -0.7 * Math.sin(Math.PI * p.x) * Math.cos(Math.PI * q) : 0.03 * Math.sin(t * 0.5 + i); p.t += dt * (up ? 0.7 * (0.95 - p.t) : 0.6 * (0.04 - p.t)); }
        p.x = Math.min(0.99, Math.max(0.01, p.x + vx * 0.17 * dt)); p.y = Math.min(0.985, Math.max(0.015, p.y + vy * 0.2 * dt));
        air.set(i, -7.4 + p.x * 15.4, -4.8 + p.y * 12, -0.6 + p.z * 3.4 + (p.x > 0.5 ? 0.9 : 0), vx * 15, vy * 12, 0, p.t, 0.6); }); air.flush(); }
      (shell.material as THREE.MeshStandardMaterial).opacity = 1 - f.part; shell.visible = f.part < 0.97;
      const pul = 0.5 + 0.3 * Math.sin(t * 4); vacM.opacity = part === 'vac' ? pul * 1.1 : 0.05 * f.part; silver.emissiveIntensity = part === 'silver' ? pul * 0.9 : 0.1; cork.emissiveIntensity = part === 'cork' ? pul * 0.8 : 0;
    },
  };
}
