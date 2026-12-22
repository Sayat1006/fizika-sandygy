import * as THREE from 'three';
import type { Fx, V3 } from '../engine';
import { Dots, NOISE, box, canvasTex, lathe, mesh, rnd, std, wood } from '../gfx';
import { forces, type Liquid, type Solid } from './physics';

/* Тау көлі, қимасы көрініп тұр. 1 бірлік = 10 см; су беті y = 0. Дене z = 0-де, судың кесілген беті z = CUT. */
const CUT = 2.6, BED = -9.5;
export const BX = 2.4;
const HOOK = 7.6;

export function buildLake() {
  const g = new THREE.Group();
  const u = { t: { value: 0 }, tint: { value: new THREE.Color('#1a7f9c') }, deep: { value: new THREE.Color('#04283c') } };
  // ── аспан
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${NOISE} uniform float t;varying vec3 p;void main(){float h=max(p.y,0.);vec3 c=mix(vec3(1.,.80,.58),vec3(.30,.58,.86),smoothstep(0.,.34,h));c=mix(c,vec3(.10,.30,.66),smoothstep(.3,.9,h));vec3 q=vec3(p.xz/(p.y+.12)*1.1,t*.012);float cl=smoothstep(.5,.78,fbm(q*vec3(.8,1.5,1.)+3.))*smoothstep(.03,.2,h);c=mix(c,vec3(1.,.95,.88),cl*.8);float s=max(0.,dot(p,normalize(vec3(-.55,.2,-.8))));c+=vec3(1.,.6,.25)*pow(s,14.)*.45+vec3(1.,.9,.7)*pow(s,900.)*4.;gl_FragColor=vec4(c,1.);}` })); g.add(sky);
  // ── таулар
  const ridge = (z: number, w: number, h: number, seed: number, rock: string, snow: number, dim: number) => {
    const geo = new THREE.PlaneGeometry(w, h, 150, 40), p = geo.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(rock), b = new THREE.Color('#f7f3ee'), haze = new THREE.Color('#d9b9a3'), c = new THREE.Color();
    const n = (x: number) => { let s = 0, A = 1, f = 1; for (let i = 0; i < 5; i++) { s += A * Math.abs(((Math.sin(x * f * 0.071 + seed * (i + 1) * 1.7) + Math.sin(x * f * 0.113 + seed * 2.3 + i)) / 2)); A *= 0.5; f *= 2.05; } return 1 - s / 1.4; };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) / h + 0.5, top = h * (0.45 + 0.6 * n(x)), y = v * top; p.setXYZ(i, x + (rnd() - 0.5) * 0.5, y, (1 - v) * h * 0.55 + (n(x * 2.2 + v * 26) - 0.5) * h * 0.13 * (1 - v * 0.6)); c.copy(a).lerp(b, THREE.MathUtils.smoothstep(y / h + (n(x * 5 + y) - 0.6) * 0.25, snow, snow + 0.12)).lerp(haze, dim); c.toArray(col, i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })); m.position.set(0, -1, z); g.add(m);
  };
  ridge(-150, 420, 66, 3.1, '#5a6d96', 0.36, 0.3); ridge(-105, 330, 30, 5.7, '#3f5f66', 0.62, 0.2);
  // шыршалы жағалау
  const shore = new THREE.Shape(); shore.moveTo(-120, -3); for (let x = -120; x <= 120; x += 2) shore.lineTo(x, 2 + Math.sin(x * 0.09) * 1.6 + Math.sin(x * 0.23 + 1) * 0.7); shore.lineTo(120, -3); const sm = new THREE.Mesh(new THREE.ShapeGeometry(shore), std('#2e5a3c', 1)); sm.position.z = -62; g.add(sm);
  const cone = new THREE.ConeGeometry(1, 3, 7); cone.translate(0, 1.5, 0); const tri = new THREE.InstancedMesh(cone, std('#1f4a38', 1, 0, { flatShading: true }), 900), o = new THREE.Object3D(), tc = new THREE.Color();
  for (let i = 0; i < 300; i++) { const x = (rnd() - 0.5) * 190, s = 0.8 + rnd() * 1.2, y = 1 + Math.sin(x * 0.09) * 1.6 + Math.sin(x * 0.23 + 1) * 0.7 + rnd() * 1.4 - 0.6; tc.setHSL(0.4 + rnd() * 0.05, 0.38, 0.17 + rnd() * 0.12); for (let k = 0; k < 3; k++) { o.position.set(x, y + k * 1.5 * s, -61 + rnd() * 1 + (i % 5)); o.scale.set(s * (1.15 - k * 0.3), s * (1 - k * 0.12), s * (1.15 - k * 0.3)); o.updateMatrix(); tri.setMatrixAt(i * 3 + k, o.matrix); tri.setColorAt(i * 3 + k, tc); } } g.add(tri);
  // ── су беті
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(260, 66 + CUT, 260, 90).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: u,
    vertexShader: `uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=.05*sin(p.x*1.3+t*1.4)+.035*sin(p.x*2.7-p.z*1.1+t*1.9);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${NOISE} uniform float t;uniform vec3 tint;varying vec3 w;void main(){float d=length(cameraPosition-w);float k=1./(1.+d*.03);vec2 q=w.xz*vec2(.8,1.6);float a=n3(vec3(q,t*.7))-.5,b=n3(vec3(q*2.7+5.,t))-.5;vec3 n=normalize(vec3((a+b*.6)*.55*k,1.,(a-b*.5)*.55*k));vec3 v=normalize(cameraPosition-w);bool up=v.y>0.;if(!up)n=-n;float f=pow(1.-abs(dot(n,v)),4.);vec3 r=reflect(-v,n);
     vec3 s=mix(vec3(1.,.78,.56),vec3(.3,.55,.85),smoothstep(0.,.4,abs(r.y)));s=mix(s,vec3(.16,.3,.3),smoothstep(.09,.02,abs(r.y)+a*.05)*.75);float g=pow(max(0.,dot(r,normalize(vec3(-.55,.2,-.8)))),160.);vec3 c=mix(tint*.75,s,.18+.8*f)+vec3(1.,.8,.5)*g*1.6;gl_FragColor=vec4(up?c:mix(tint*1.1,vec3(.8,.95,1.),f*.6),up?mix(.62,.97,smoothstep(8.,40.,d)):.55);}` })); surf.position.set(0, 0, CUT - (66 + CUT) / 2); surf.renderOrder = 2; g.add(surf);
  // ── қима: судың алдыңғы беті
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(260, 14, 400, 1).translate(0, -7, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);if(position.y>-.1)p.y+=.05*sin(p.x*1.3+t*1.4)+.035*sin(p.x*2.7-p.z*1.1+t*1.9);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'uniform vec3 tint,deep;uniform float t;varying vec3 w;void main(){float d=clamp(-w.y/9.5,0.,1.);float e=smoothstep(-.16,-.0,w.y-.05*sin(w.x*1.3+t*1.4)-.035*sin(w.x*2.7-w.z*1.1+t*1.9));gl_FragColor=vec4(mix(mix(tint*1.15,deep,pow(d,.7)),vec3(.85,.97,1.),e*.7),mix(.2,.5,d)+e*.45);}' })); cut.position.z = CUT; cut.renderOrder = 6; g.add(cut);
  // ── су асты: артқы фон, сәулелер, түп, тастар, балдыр, балық
  const back = new THREE.Mesh(new THREE.PlaneGeometry(150, 12).translate(0, -6, 0), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `${NOISE} uniform float t;uniform vec3 tint,deep;varying vec3 w;void main(){float d=clamp(-w.y/9.5,0.,1.);vec3 c=mix(tint*1.25+.05,deep,smoothstep(0.,1.,d));float x=w.x+w.y*.45;float r=n3(vec3(x*.55,t*.18,1.))*n3(vec3(x*1.7,t*.3,4.));c+=vec3(.75,1.,.9)*pow(r,1.6)*(1.-d)*.75;gl_FragColor=vec4(c,1.);}` })); back.position.set(0, 0.05, -11); g.add(back);
  const bg = new THREE.PlaneGeometry(90, 22, 160, 40).rotateX(-Math.PI / 2), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i); bp.setY(i, Math.sin(x * 0.4) * 0.35 + Math.sin(x * 0.9 + z * 0.7) * 0.2 + Math.sin(z * 0.6) * 0.3 + Math.max(0, -x - 6) * 0.13 + rnd() * 0.08); } bg.computeVertexNormals();
  const sandU = u; const sand = std('#a08f6c', 1); sand.onBeforeCompile = (s) => { s.uniforms.t = sandU.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\nuniform float t;varying vec3 vW;`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat q=abs(n3(vec3(vW.xz*1.3,t*.35))-.5)+abs(n3(vec3(vW.xz*1.9+7.,t*.28))-.5);gl_FragColor.rgb+=vec3(.45,.6,.45)*pow(max(0.,1.-q*2.6),5.)*.55;'); };
  const bed = new THREE.Mesh(bg, sand); bed.position.set(0, BED, CUT - 11); bed.receiveShadow = true; g.add(bed);
  const rockG = [0, 1, 2].map(() => { const r = new THREE.IcosahedronGeometry(1, 2), p = r.attributes.position, m = new Map<string, number>(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.8 + rnd() * 0.35); const f = m.get(k)!; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.7, p.getZ(i) * f); } r.computeVertexNormals(); return r; });
  for (let i = 0; i < 46; i++) { const s = 0.25 + rnd() ** 3 * 2.1, x = (rnd() - 0.5) * 44, z = CUT - 1.6 - rnd() * 11; if (Math.abs(x - BX) < 2.4 && z > -3) continue; const m = mesh(rockG[i % 3], std(['#6d6f68', '#7c7565', '#58645f'][i % 3], 0.95, 0, { flatShading: true }), x, BED + s * 0.35 + Math.max(0, -x - 6) * 0.13, z); m.scale.setScalar(s); m.rotation.y = rnd() * 6; g.add(m); }
  const weeds: THREE.Mesh[] = []; for (let i = 0; i < 60; i++) { const h = 1.2 + rnd() * 3.4, p = new THREE.PlaneGeometry(0.22, h, 1, 10).translate(0, h / 2, 0), x = rnd() > 0.5 ? -15 + rnd() * 11 : 7.5 + rnd() * 12, m = mesh(p, std(i % 2 ? '#3d7a46' : '#5c8c3c', 0.9, 0, { side: THREE.DoubleSide }), x, BED + Math.max(0, -x - 6) * 0.13, CUT - 1.5 - rnd() * 8); m.userData = { b: Float32Array.from(p.attributes.position.array), ph: rnd() * 6, h }; weeds.push(m); g.add(m); }
  const fishG = new THREE.SphereGeometry(1, 16, 10); { const p = fishG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x * 0.62, p.getY(i) * 0.2 * (1 - 0.3 * x), p.getZ(i) * 0.1); } } const tail = new THREE.ConeGeometry(0.2, 0.34, 4).rotateZ(-Math.PI / 2); tail.scale(1, 1, 0.2);
  const fish = Array.from({ length: 11 }, (_, i) => { const f = new THREE.Group(), m = std(['#d98d4a', '#9fb4b8', '#c96a48'][i % 3], 0.4, 0.3); f.add(mesh(fishG, m, 0, 0, 0, false)); const tl = mesh(tail, m, -0.68, 0, 0, false); f.add(tl); f.userData = { x: rnd() * 40, y: -2.6 - rnd() * 5.4, z: -2.5 - rnd() * 6, v: (0.35 + rnd() * 0.5) * (i % 4 ? 1 : -1), tl }; f.scale.setScalar(0.7 + rnd() * 0.6); g.add(f); return f; });
  const motes = new Dots(150, true, 1); for (let i = 0; i < 150; i++) { motes.pos.set([(rnd() - 0.5) * 30, -0.4 - rnd() * 8.6, 1.8 - rnd() * 9], i * 3); motes.size[i] = 0.05 + rnd() * 0.05; motes.alpha[i] = 0.12 + rnd() * 0.25; } motes.obj.renderOrder = 3; g.add(motes.obj);
  // ── ағаш көпірше мен арқалық
  const pl = std('#ffffff', 0.8, 0, { map: wood('#8d6a48', '#3e2815', 1, 1) }), rope = std('#d8c39a', 0.9);
  const post = (x: number, z: number, top: number) => g.add(mesh(new THREE.CylinderGeometry(0.34, 0.38, top - BED, 20), pl, x, (top + BED) / 2, z));
  post(8.6, -1.2, 9.4); post(8.6, -4.6, 1.7); post(13.6, -1.2, 1.7); post(13.6, -4.6, 1.7);
  for (let i = 0; i < 9; i++) { const b = box(1.02, 0.22, 4.9, pl, 7.7 + i * 1.12, 1.55 + (rnd() - 0.5) * 0.05, -2.9); b.rotation.y = (rnd() - 0.5) * 0.02; g.add(b); }
  const beam = mesh(new THREE.CylinderGeometry(0.26, 0.3, 8.4, 20), pl, 5.4, 8.7, -0.6); beam.rotation.z = Math.PI / 2; beam.rotation.y = -0.1; g.add(beam); const brace = mesh(new THREE.CylinderGeometry(0.17, 0.17, 4, 16), pl, 7.3, 7.3, -1); brace.rotation.z = Math.PI / 4; g.add(brace);
  const wheel = mesh(new THREE.TorusGeometry(0.42, 0.12, 12, 32), std('#4c4f55', 0.4, 0.8), BX, 8.25, 0); g.add(wheel); g.add(mesh(new THREE.TorusGeometry(0.33, 0.05, 8, 24), rope, BX, 8.72, -0.2));
  // ── динамометр
  const dyn = new THREE.Group(); dyn.position.set(BX, 0, 0); g.add(dyn);
  const L0 = 2.6, face = canvasTex(256, 640, (c) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, 256, 640); c.fillStyle = '#1b2430'; c.font = '700 44px Arial'; c.textAlign = 'left'; for (let n = 0; n <= 60; n += 2) { const y = 60 + (n / 60) * 540, big = n % 10 === 0; c.fillRect(40, y - (big ? 3 : 1.5), big ? 74 : 40, big ? 6 : 3); if (big) c.fillText(String(n), 130, y + 15); } c.font = '700 40px Arial'; c.fillStyle = '#c23b22'; c.fillText('Н', 206, 44); });
  dyn.add(box(0.92, L0, 0.34, std('#c8472f', 0.35, 0.1), 0, 0, 0)); const fm = mesh(new THREE.PlaneGeometry(0.78, L0 - 0.24), std('#ffffff', 0.6, 0, { map: face }), 0, 0, 0.176, false); dyn.add(fm); const ptr = mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), std('#e0221a', 0.3, 0, { emissive: '#c01008', emissiveIntensity: 0.5 }), -0.1, 0, 0.22, false); dyn.add(ptr); dyn.add(mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 20), std('#d5d9de', 0.2, 1), 0, L0 / 2 + 0.16, 0));
  const pull = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 10), std('#d5d9de', 0.2, 1), 0, 0, 0); dyn.add(pull);
  const line = mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), rope, BX, 0, 0), line2 = mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), rope, BX, 0, 0); g.add(line, line2);
  const setLine = (m: THREE.Mesh, a: number, b: number) => { m.scale.y = Math.max(0.01, a - b); m.position.y = (a + b) / 2; };
  // ── дене
  const speck = (a: string, bs: string[]) => canvasTex(256, 256, (c) => { c.fillStyle = a; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { c.fillStyle = bs[i % bs.length]; c.globalAlpha = 0.25 + rnd() * 0.5; const s = 1 + rnd() * 4; c.fillRect(rnd() * 256, rnd() * 256, s, s); } });
  const skins: Record<Solid, THREE.MeshStandardMaterial> = { stone: std('#ffffff', 0.85, 0, { map: speck('#9a948c', ['#5f5b57', '#d2ccc3', '#7d6f66']) }), iron: std('#8a9099', 0.5, 0.55), alu: std('#eef2f6', 0.32, 0.55) };
  const body = mesh(new THREE.BoxGeometry(1, 2, 1, 1, 1, 1), skins.stone, BX, 0, 0); g.add(body); const ring = mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 20), std('#d5d9de', 0.2, 1), BX, 0, 0); g.add(ring);
  // ── күштер мен қысым бағыттамалары
  const arrow = (c: string, w = 0.09) => { const a = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false }), s = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 14).translate(0, 0.5, 0), m), h = new THREE.Mesh(new THREE.ConeGeometry(w * 2.6, w * 5, 18).translate(0, w * 2.5, 0), m); s.renderOrder = h.renderOrder = 8; a.add(s, h); g.add(a); return { a, m, set(len: number, k = 1) { a.visible = len > 0.03 && k > 0.02; const L = Math.max(0.01, len - w * 5); s.scale.y = L; h.position.y = L; h.scale.setScalar(Math.min(1, len / (w * 5))); m.opacity = k; } }; };
  const aG = arrow('#ff5a3c'), aA = arrow('#38d3ff'), aT = arrow('#ffd35a');
  const pr = [...Array(3)].flatMap((_, i) => [['top', i], ['bot', i], ['l', i], ['r', i]] as [string, number][]).map(([s, i]) => ({ s, i, ar: arrow(s === 'bot' ? '#38d3ff' : s === 'top' ? '#ff9a5a' : '#dcecff', 0.05) }));
  // ── ауа шары
  const bal = new THREE.Group(); g.add(bal); const env = lathe([[0.9, 0], [1.5, 1], [2.9, 2.9], [3.9, 5], [3.95, 6.6], [3.1, 8.3], [1.6, 9.3], [0, 9.6]], 48), ec = new Float32Array(env.attributes.position.count * 3), cs = ['#ffcf3f', '#19a7b8', '#f7f1e3', '#e2572c'].map((x) => new THREE.Color(x)); for (let i = 0; i < ec.length / 3; i++) cs[Math.floor(i / 8 / 3) % 4].toArray(ec, i * 3); env.setAttribute('color', new THREE.BufferAttribute(ec, 3));
  const em = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: '#ff7a2a', emissiveIntensity: 0 }); bal.add(mesh(env, em, 0, 0, 0, false)); bal.add(box(1.2, 0.85, 1.2, std('#9a6b3c', 0.9), 0, -2.4, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 6), rope, x * 0.68, -1, z * 0.68, false); r.rotation.set(z * 0.1, 0, -x * 0.1); bal.add(r); }
  const fl = mesh(new THREE.ConeGeometry(0.24, 1.3, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb04a').multiplyScalar(2.4), transparent: true }), 0, -0.6, 0, false); bal.add(fl);
  // жарық
  const sun = new THREE.DirectionalLight('#ffe0b8', 3.1); sun.position.set(-9, 13, 12); sun.target.position.set(BX, -1, 0); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 }); sun.shadow.bias = -0.0008; g.add(sun, sun.target); g.add(new THREE.HemisphereLight('#bcd9ff', '#4c6a58', 1.1));

  let big = false, solid: Solid = 'stone', liq: Liquid = 'water', want = -0.34, top = -0.34, k = 1, kw = 1, hot = 0, hotW = 0, by = 0; // top — үстіңгі беттің тереңдігі, м
  const tintW: Record<Liquid, [string, string]> = { water: ['#1a7f9c', '#04283c'], kero: ['#a88a3a', '#3d2c0c'], dead: ['#2f9a92', '#0b4340'] }, c1 = new THREE.Color(), c2 = new THREE.Color();
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = { dyn: V(), body: V(), fa: V(), mg: V(), ptop: V(), pbot: V(), balloon: V(), surf: V(-1.2, 0, CUT) };
  return {
    group: g, dots: [motes], bg: '#9cc4e4', env: 0.35, shadows: 'live' as const, fog: ['#e3c2a6', 60, 330] as [string, number, number], anchors: A as Record<string, THREE.Vector3>, door: undefined as [V3, V3] | undefined,
    lower(m: number) { want = m; }, depth: () => top, setSolid(s: Solid) { solid = s; body.material = skins[s]; }, setLiquid(l: Liquid) { liq = l; }, solid: () => solid, liquid: () => liq,
    /** кіші дене (B есебі): V = 0,2 дм³ */ small(on: boolean) { kw = on ? Math.cbrt(0.1) : 1; }, /** ауыр темір сыюы үшін күштердің ұсақ масштабы (екі денеге бірдей) */ coarse(on: boolean) { big = on; }, burn(on: boolean) { hotW = on ? 1 : 0; }, now: () => forces(solid, liq, top, k),
    update(t: number, dt: number, f: Fx) {
      u.t.value = t; u.tint.value.lerp(c1.set(tintW[liq][0]), Math.min(1, dt * 2)); u.deep.value.lerp(c2.set(tintW[liq][1]), Math.min(1, dt * 2));
      top += Math.max(-0.55 * dt, Math.min(0.55 * dt, want - top)); k += (kw - k) * Math.min(1, dt * 4);
      const F = forces(solid, liq, top, k), H = 2 * k, yT = -top * 10, yC = yT - H / 2, yB = yT - H;
      body.scale.setScalar(k); body.position.y = yC; body.rotation.y = 0.35 + Math.sin(t * 0.5) * 0.04; ring.position.y = yT + 0.12;
      // динамометр судың бетінде қалады, жіп ұзарады
      const dy = Math.max(3.1, Math.min(5.4, yT + 1.6 + L0 / 2)), px = L0 / 2 - 0.12 - (60 / 640) * (L0 - 0.24) - (Math.min(61.5, F.P) / 60) * (540 / 640) * (L0 - 0.24);
      dyn.position.y = dy; ptr.position.y = px; pull.scale.y = 0.9; pull.position.y = -L0 / 2 - 0.3; setLine(line, HOOK + 0.6, dy + L0 / 2 + 0.3); setLine(line2, dy - L0 / 2 - 0.7, yT + 0.2); wheel.rotation.z = top * 14;
      // күш бағыттамалары: 20 Н = 1,6 бірлік
      const sc = k < 0.7 ? 0.4 : big ? 0.024 : 0.055, z = 0.75;
      aG.a.position.set(BX - 0.3 * k, yC, z); aG.a.rotation.z = Math.PI; aG.set(F.mg * sc, f.forces); aA.a.position.set(BX + 0.3 * k, yC, z); aA.set(F.Fa * sc, f.forces); aT.a.position.set(BX, yT + 0.2, z); aT.set(F.P * sc, (f.forces || 0) * 0.9);
      for (const { s, i, ar } of pr) { const o = (i - 1) * 0.36; if (s === 'top' || s === 'bot') { const len = (s === 'top' ? F.Ftop : F.Fbot) * 0.03; ar.a.position.set(BX + o, s === 'top' ? yT + len + 0.06 : yB - len - 0.06, z * 0.8); ar.a.rotation.z = s === 'top' ? Math.PI : 0; ar.set(len, f.press); } else { const y = yT - 0.35 - i * 0.65, len = Math.max(0, -y) * 0.3 * 0.55; ar.a.position.set(BX + (s === 'l' ? -0.62 - len : 0.62 + len), y, z * 0.8); ar.a.rotation.z = s === 'l' ? -Math.PI / 2 : Math.PI / 2; ar.set(len, (f.press || 0) * 0.65); } }
      weeds.forEach((m) => { const p = m.geometry.attributes.position, { b, ph, h } = m.userData; for (let i = 0; i < p.count; i++) { const y = b[i * 3 + 1] / h; p.setX(i, b[i * 3] * (1 - y * 0.8) + Math.sin(t * 0.9 + ph + y * 2.6) * 0.4 * y * y * h * 0.3); } p.needsUpdate = true; });
      fish.forEach((m) => { const d = m.userData; d.x += d.v * dt; const x = ((((d.x + 20) % 40) + 40) % 40) - 20; m.position.set(x, d.y + Math.sin(t * 0.6 + d.z) * 0.2, d.z); m.rotation.y = d.v > 0 ? 0 : Math.PI; d.tl.rotation.y = Math.sin(t * 7 * Math.abs(d.v) + d.z) * 0.5; });
      hot += (hotW - hot) * Math.min(1, dt * 1.2); by += (hot * 9 - by) * Math.min(1, dt * 0.45); bal.position.set(-1 + Math.sin(t * 0.15) * 0.5, 27 + by + Math.sin(t * 0.5) * 0.2, -26); em.emissiveIntensity = hot * 0.2; fl.visible = hot > 0.05; fl.scale.set(1, hot * (0.85 + 0.2 * Math.sin(t * 23)), 1);
      A.dyn.set(BX + 0.5, dy + 0.1, 0.2); A.body.set(BX + 0.6 * k, yC, 0.4); A.fa.set(BX + 0.3 * k + 0.12, yC + F.Fa * sc * 0.75, z); A.mg.set(BX - 0.3 * k - 0.12, yC - F.mg * sc * 0.85, z); A.ptop.set(BX + 0.55, yT + F.Ftop * 0.03 + 0.1, z); A.pbot.set(BX + 0.55, yB - F.Fbot * 0.03 - 0.1, z); A.balloon.copy(bal.position).add(V(0, 10.2, 0));
    },
  };
}
