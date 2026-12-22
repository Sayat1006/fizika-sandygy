import * as THREE from 'three';
import type { Fx, V3 } from '../engine';
import { Dots, box, canvasTex, glass, lathe, mesh, rnd, std, wood } from '../gfx';
import { amps, glow, turns, type Res } from './physics';

/* Түнгі шеберхана үстелі: реттелетін ток көзі → амперметр → шиыршық. 1 бірлік ≈ 5 см. Оң жақта 12 В шам мен 220 В розетка. */
export const LX = 15.6; // шам
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PS = v3(0.9, 0, -1.4), AM = v3(6.4, 0, -1), CO = v3(3.6, 0.72, 2);

export function buildBench() {
  const g = new THREE.Group();
  // ── бөлме
  const wall = mesh(new THREE.PlaneGeometry(60, 22), std('#27344f', 0.95), 6, 6, -4.2); g.add(wall);
  const peg = canvasTex(256, 256, (c) => { c.fillStyle = '#b98d5e'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? '#a87c4d' : '#c79c6c'; c.globalAlpha = 0.25; c.fillRect(rnd() * 256, rnd() * 256, 12 + rnd() * 30, 1.5); } c.globalAlpha = 1; c.fillStyle = '#4b3219'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.beginPath(); c.arc(32 + x * 64, 32 + y * 64, 6, 0, 7); c.fill(); } }, 7, 3);
  g.add(mesh(new THREE.BoxGeometry(13, 5.6, 0.16), std('#ffffff', 0.85, 0, { map: peg }), 3.8, 5.4, -4));
  g.add(box(34, 0.5, 9, std('#ffffff', 0.42, 0, { map: wood('#8a5a34', '#371c0b', 5, 1.4) }), 7, -0.25, 0)); g.add(box(34, 8, 0.3, std('#151b2b', 0.9), 7, -4.5, 3.6));
  // құралдар
  const steel = std('#c9ced6', 0.28, 0.95), red = std('#c8402c', 0.45), yel = std('#e2a52c', 0.45), blk = std('#1a1d24', 0.5, 0.2);
  [[-0.6, 6.7, red], [0.3, 6.7, yel], [1.2, 6.7, red]].forEach(([x, y, m], i) => { g.add(mesh(new THREE.CapsuleGeometry(0.17, 0.9, 6, 14), m as THREE.Material, x as number, y as number, -3.7), mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.5 + i * 0.25, 10), steel, x as number, (y as number) - 1.3 - i * 0.12, -3.7)); });
  for (const s of [-1, 1]) { const h = mesh(new THREE.CapsuleGeometry(0.13, 1.5, 6, 12), std('#2f6fd0', 0.5), 8.2 + s * 0.28, 5.4, -3.7); h.rotation.z = s * 0.2; g.add(h); const j = mesh(new THREE.ConeGeometry(0.16, 0.95, 4), steel, 8.2 + s * 0.09, 6.95, -3.7); g.add(j); } g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 20).rotateX(Math.PI / 2), steel, 8.2, 6.4, -3.65));
  const tape = mesh(new THREE.TorusGeometry(0.5, 0.2, 14, 36), std('#1f8f86', 0.5), 6.4, 6.6, -3.65); g.add(tape); const tape2 = mesh(new THREE.TorusGeometry(0.42, 0.18, 14, 36), yel, 6.4, 5.2, -3.65); g.add(tape2);
  g.add(box(11, 0.18, 1.3, std('#ffffff', 0.6, 0, { map: wood('#8a5a34', '#371c0b', 2, 1) }), 15.4, 7, -3.5)); ['#c8402c', '#2f6fd0', '#e2a52c', '#1f8f86', '#d8d2c4'].forEach((c, i) => { const h = 0.8 + (i % 3) * 0.35; g.add(box(1.3, h, 0.9, std(c, 0.7), 11.4 + i * 1.75, 7.1 + h / 2, -3.45)); });
  // ── ток көзі
  const ps = new THREE.Group(); ps.position.copy(PS); g.add(ps); ps.add(box(3.6, 2.2, 2, std('#e9ebee', 0.45, 0.1), 0, 1.15, 0), box(3.36, 1.96, 0.06, std('#2a303c', 0.5, 0.2), 0, 1.15, 1.02)); for (const x of [-1.4, 1.4]) ps.add(box(0.4, 0.12, 1.6, blk, x, 0.03, 0));
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 192; const cx = cv.getContext('2d')!, scr = new THREE.CanvasTexture(cv); scr.colorSpace = THREE.SRGBColorSpace; let shown = '';
  const draw = (s: string) => { if (s === shown) return; shown = s; cx.fillStyle = '#04100c'; cx.fillRect(0, 0, 384, 192); cx.fillStyle = '#5dffb0'; cx.font = '700 128px Arial'; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.fillText(s, 270, 102); cx.font = '700 84px Arial'; cx.textAlign = 'left'; cx.fillText('В', 290, 112); scr.needsUpdate = true; };
  const sm = mesh(new THREE.PlaneGeometry(1.9, 0.95), new THREE.MeshBasicMaterial({ map: scr }), -0.55, 1.45, 1.06, false); ps.add(sm);
  const knob = mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.3, 32).rotateX(Math.PI / 2), std('#d9dde3', 0.3, 0.7), 1.05, 1.45, 1.18); knob.add(box(0.06, 0.24, 0.04, red, 0, 0.17, 0.16)); ps.add(knob);
  const jack = (m: THREE.Material, x: number) => { const j = mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.34, 20).rotateX(Math.PI / 2), m, x, 0.5, 1.16); ps.add(j); }; jack(red, 0.5); jack(blk, -0.5);
  // ── амперметр (0–3 А)
  const am = new THREE.Group(); am.position.copy(AM); am.rotation.y = -0.28; g.add(am); am.add(box(2.5, 2.3, 1.3, std('#20242d', 0.4, 0.2), 0, 1.15, 0));
  const face = canvasTex(512, 400, (c) => { c.fillStyle = '#fbf7ec'; c.fillRect(0, 0, 512, 400); c.strokeStyle = c.fillStyle = '#1a2230'; c.lineWidth = 5; c.beginPath(); c.arc(256, 350, 250, Math.PI * 1.22, Math.PI * 1.78); c.stroke(); c.font = '700 46px Arial'; c.textAlign = 'center'; for (let i = 0; i <= 30; i++) { const a = Math.PI * (1.22 + (i / 30) * 0.56), b = i % 10 === 0, r = b ? 210 : i % 5 ? 234 : 224; c.lineWidth = b ? 8 : 3; c.beginPath(); c.moveTo(256 + Math.cos(a) * r, 350 + Math.sin(a) * r); c.lineTo(256 + Math.cos(a) * 250, 350 + Math.sin(a) * 250); c.stroke(); if (b) c.fillText(String(i / 10), 256 + Math.cos(a) * 172, 366 + Math.sin(a) * 172); } c.font = '700 78px Arial'; c.fillText('A', 256, 330); });
  am.add(mesh(new THREE.PlaneGeometry(2.1, 1.64), std('#ffffff', 0.6, 0, { map: face }), 0, 1.3, 0.66, false)); const ndl = new THREE.Group(); ndl.position.set(0, 1.3 - 0.62, 0.7); ndl.add(mesh(new THREE.BoxGeometry(0.035, 0.98, 0.02).translate(0, 0.49, 0), std('#e0221a', 0.4, 0, { emissive: '#a01008', emissiveIntensity: 0.4 }), 0, 0, 0, false)); am.add(ndl); am.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20).rotateX(Math.PI / 2), blk, 0, 0.68, 0.72, false));
  const amL = v3(-0.8, 0.22, 0.7).applyEuler(am.rotation).add(AM), amR = v3(0.8, 0.22, 0.7).applyEuler(am.rotation).add(AM); for (const p of [amL, amR]) g.add(mesh(new THREE.SphereGeometry(0.15, 16, 12), steel, p.x, p.y, p.z));
  // ── шиыршық
  const cer = std('#efe9dc', 0.55); g.add(box(5.2, 0.16, 1.2, std('#3a2a1c', 0.7), CO.x, 0.08, CO.z)); for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.66, 20), cer, CO.x + s * 2.25, 0.4, CO.z), mesh(new THREE.SphereGeometry(0.15, 18, 12), steel, CO.x + s * 2.25, CO.y + 0.06, CO.z));
  const helix = (R: number) => { const n = turns(R), p: THREE.Vector3[] = [], S = n * 18; for (let i = 0; i <= S; i++) { const u = i / S, a = u * n * Math.PI * 2, r = 0.36 * Math.min(1, Math.min(u, 1 - u) * n * 1.2); p.push(v3(CO.x - 2.25 + u * 4.5, CO.y + 0.1 + Math.sin(a) * r, CO.z + Math.cos(a) * r)); } return p; };
  const coilM = std('#a7a19a', 0.4, 0.8, { emissive: '#ff4a12', emissiveIntensity: 0 });
  const redW = std('#c8402c', 0.5), blkW = std('#23272f', 0.5);
  const A1 = [v3(PS.x + 0.5, 0.5, PS.z + 1.35), v3(PS.x + 0.9, 0.12, PS.z + 1.9), v3(3.6, 0.07, 0.6), v3(amL.x - 0.5, 0.09, amL.z + 0.5), amL], A2 = [amR, v3(amR.x + 0.55, 0.09, amR.z + 0.7), v3(7.3, 0.07, 1.7), v3(6.5, 0.2, 2.1), v3(CO.x + 2.25, CO.y + 0.1, CO.z)], A3 = [v3(CO.x - 2.25, CO.y + 0.1, CO.z), v3(0.7, 0.2, 2), v3(-0.4, 0.07, 1.2), v3(PS.x - 0.7, 0.14, PS.z + 1.9), v3(PS.x - 0.5, 0.5, PS.z + 1.35)];
  const cu = (p: THREE.Vector3[]) => new THREE.CatmullRomCurve3(p, false, 'centripetal'); [[A1, redW], [A2, redW], [A3, blkW]].forEach(([p, m]) => g.add(mesh(new THREE.TubeGeometry(cu(p as THREE.Vector3[]), 80, 0.065, 12), m as THREE.Material)));
  // электрондар «−» полюстен шығып, шиыршық пен амперметр арқылы «+» полюске барады
  const rs = ['4', '8', '16', '20'] as Res[], coils = {} as Record<Res, THREE.Mesh>, paths = {} as Record<Res, THREE.Vector3[]>;
  for (const k of rs) { const h = helix(+k); coils[k] = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(h), h.length, 0.045, 10), coilM); g.add(coils[k]); const raw = [...cu(A3).getSpacedPoints(60).reverse(), ...h, ...cu(A2).getSpacedPoints(60).reverse(), ...cu(A1).getSpacedPoints(60).reverse()]; let L = 0; const acc = raw.map((p, i) => (L += i ? p.distanceTo(raw[i - 1]) : 0)); const out: THREE.Vector3[] = []; let j = 0; for (let i = 0; i < 1400; i++) { const d = (i / 1399) * L; while (j < raw.length - 2 && acc[j + 1] < d) j++; out.push(raw[j].clone().lerp(raw[j + 1], (d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]))); } (out as THREE.Vector3[] & { len?: number }).len = L; paths[k] = out; }
  const NE = 120, el = new Dots(NE, true, 0.85); for (let i = 0; i < NE; i++) el.col.set([0.35, 0.85, 1.5], i * 3); el.mat.depthTest = false; el.obj.renderOrder = 7; g.add(el.obj);
  const coilL = new THREE.PointLight('#ff6a22', 0, 7, 1.7); coilL.position.set(CO.x, CO.y + 0.9, CO.z + 0.4); g.add(coilL);
  // ── ауадағы график: I(U)
  const gr = new THREE.Group(); gr.position.set(1.7, 3.3, -0.2); g.add(gr); const GW = 4.8, GH = 3.2, TX = canvasTex(1024, 720, (c) => { const x0 = 110, y0 = 610, w = 820, h = 547; c.clearRect(0, 0, 1024, 720); c.fillStyle = 'rgba(6,14,34,.96)'; c.beginPath(); c.roundRect(0, 0, 1024, 720, 40); c.fill(); c.strokeStyle = 'rgba(140,200,255,.28)'; c.lineWidth = 2; c.font = '600 38px Arial'; c.fillStyle = '#d6ebff'; for (let i = 0; i <= 6; i++) { const x = x0 + (i / 6) * w; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - h); c.stroke(); c.textAlign = 'center'; c.fillText(String(i * 2), x, y0 + 48); } for (let i = 0; i <= 6; i++) { const y = y0 - (i / 6) * h; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); c.textAlign = 'right'; if (i && i % 2 === 0) c.fillText(String(i / 2), x0 - 18, y + 13); } c.strokeStyle = '#d6ebff'; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y0 - h - 10); c.lineTo(x0, y0); c.lineTo(x0 + w + 20, y0); c.stroke(); c.textAlign = 'left'; c.fillText('I, А', x0 + 18, 50); c.textAlign = 'right'; c.fillText('U, В', 1000, y0 + 100 > 700 ? 700 : y0 + 90); });
  const px = (U: number) => (110 + (U / 12) * 820) / 1024 * GW, py = (I: number) => GH - (610 - (I / 3) * 547) / 720 * GH;
  const pane = mesh(new THREE.PlaneGeometry(GW, GH).translate(GW / 2, GH / 2, 0), new THREE.MeshBasicMaterial({ map: TX, transparent: true }), 0, 0, 0, false); gr.add(pane);
  const mkL = (c: string) => { const m = mesh(new THREE.BoxGeometry(1, 0.045, 0.02).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true }), px(0), py(0), 0.03, false); gr.add(m); return m; };
  const gl = { '4': mkL('#ff9a4a'), '8': mkL('#5dd2ff'), '16': mkL('#a4f07a') } as Record<string, THREE.Mesh>; for (const k of ['4', '8', '16']) { const U = Math.min(12, 3 * +k), dx = px(U) - px(0), dy = py(U / +k) - py(0); gl[k].scale.x = Math.hypot(dx, dy); gl[k].rotation.z = Math.atan2(dy, dx); }
  const dot = mesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.6), transparent: true }), 0, 0, 0.07, false); gr.add(dot);
  // ── 12 В шам және 220 В розетка
  const lm = new THREE.Group(); lm.position.set(LX, 0, 0.4); g.add(lm); lm.add(mesh(new THREE.CylinderGeometry(1, 1.15, 0.35, 40), std('#ffffff', 0.55, 0, { map: wood('#8a5a34', '#371c0b') }), 0, 0.18, 0), mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.6, 32), blk, 0, 0.62, 0), mesh(lathe([[0.36, 0], [0.38, 0.08], [0.34, 0.14], [0.38, 0.2], [0.34, 0.26], [0.38, 0.32], [0.34, 0.4]]), std('#c9a45c', 0.3, 0.9), 0, 0.9, 0));
  const bm = glass('#e6f2ff', 0.8), bulb = mesh(lathe([[0.34, 0], [0.4, 0.3], [0.72, 0.8], [0.98, 1.35], [0.98, 1.85], [0.7, 2.35], [0.35, 2.55], [0, 2.6]], 64), bm, 0, 1.28, 0, false); bulb.renderOrder = 5; lm.add(bulb);
  const soot = mesh(lathe([[0.4, 0.32], [0.7, 0.8], [0.95, 1.35], [0.95, 1.85], [0.68, 2.32], [0, 2.55]], 48), new THREE.MeshBasicMaterial({ color: '#0b0a0a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, 1.28, 0, false); soot.renderOrder = 4; lm.add(soot);
  for (const s of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8), steel, s * 0.2, 2, 0, false); w.rotation.z = -s * 0.12; lm.add(w); }
  const fil = (a: number, b: number) => { const p: THREE.Vector3[] = []; for (let i = 0; i <= 160; i++) { const u = a + (i / 160) * (b - a), q = u * 26 * Math.PI; p.push(v3(-0.3 + 0.6 * u, 2.68 + Math.sin(u * Math.PI) * 0.16 + Math.sin(q) * 0.045, Math.cos(q) * 0.045)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 220, 0.013, 6); };
  const fm = std('#8c8f96', 0.5, 0.8, { emissive: '#ffb45a', emissiveIntensity: 0 }), whole = mesh(fil(0, 1), fm, 0, 0, 0, false), b1 = mesh(fil(0, 0.4), fm, 0, 0, 0, false), b2 = mesh(fil(0.6, 1), fm, 0, 0, 0, false); b1.rotation.z = -0.06; b2.rotation.z = 0.06; lm.add(whole, b1, b2);
  const bl = new THREE.PointLight('#ffd59a', 0, 30, 1.5); bl.position.set(LX, 2.8, 0.9); g.add(bl);
  const SX = LX + 3.5, SY = 3.4, soc = new THREE.Group(); soc.position.set(SX, SY, -4.08); g.add(soc); soc.add(box(1.9, 1.9, 0.18, std('#f4f2ec', 0.35), 0, 0, 0.05), mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 40).rotateX(Math.PI / 2), std('#dcd9d1', 0.5), 0, 0, 0.15)); for (const s of [-1, 1]) soc.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16).rotateX(Math.PI / 2), std('#0a0a0c', 0.9), s * 0.27, 0, 0.19));
  const plug = new THREE.Group(); g.add(plug); plug.add(mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.7, 28).rotateX(Math.PI / 2), blk, 0, 0, 0.35)); for (const s of [-1, 1]) plug.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 12).rotateX(Math.PI / 2), steel, s * 0.27, 0, -0.27));
  const out = v3(SX - 0.7, 0.5, 0.6), inn = v3(SX, SY, -3.85); let cable: THREE.Mesh | null = null, lastP = -1; const lay = (q: number) => { const c = plug.position.clone().add(v3(0, 0, 0.75).applyEuler(plug.rotation)); cable?.geometry.dispose(); const geo = new THREE.TubeGeometry(cu([v3(LX + 0.45, 0.6, 0.4), v3(LX + 1.2, 0.12, 0.7), v3(LX + 2, 0.08, 1.3 - q * 0.8), c.clone().add(v3(0, -0.25 - q, 0.55 + q * 0.6)), c]), 60, 0.07, 10); if (cable) cable.geometry = geo; else { cable = mesh(geo, blkW); g.add(cable); } };
  const smoke = new Dots(46, false, 1), sp = Array.from({ length: 46 }, (_, i) => ({ l: i / 46, a: rnd() * 6 })); for (let i = 0; i < 46; i++) smoke.col.set([0.6, 0.6, 0.64], i * 3); smoke.obj.renderOrder = 8; g.add(smoke.obj);
  // ── жарық
  const shade = new THREE.Group(); shade.position.set(4, 9.4, 1); g.add(shade); shade.add(mesh(lathe([[0.2, 0.6], [0.4, 0.5], [1.5, -0.2], [1.55, -0.3]]), std('#1f8f86', 0.4, 0.2, { side: THREE.DoubleSide }), 0, 0, 0, false), mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(2) }), 0, -0.1, 0, false));
  const spot = new THREE.SpotLight('#ffd2a0', 420, 34, 0.95, 0.8, 1.8); spot.position.set(4, 9.2, 1.6); spot.target.position.set(4, 0, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.radius = 6; g.add(spot, spot.target);
  const s2 = new THREE.SpotLight('#ffd2a0', 170, 30, 0.8, 0.9, 1.8); s2.position.set(LX + 1, 9, 4); s2.target.position.set(LX + 1.5, 1.4, -1); g.add(s2, s2.target); const cool = new THREE.DirectionalLight('#7f9cff', 0.75); cool.position.set(-8, 7, 8); g.add(cool);

  let U = 8, uS = 8, R: Res = '8', ph = 0, boom = -1, pg = 0, iS = 1;
  return {
    group: g, dots: [el, smoke], bg: '#0b1020', env: 0.3, shadows: 'once' as const, door: [[CO.x + 0.6, CO.y + 0.1, CO.z + 0.9], [CO.x - 1, CO.y + 0.1, CO.z]] as [V3, V3],
    anchors: { ps: v3(PS.x - 0.5, 2.4, PS.z + 0.6), am: v3(AM.x, 2.5, AM.z + 0.4), coil: v3(CO.x, CO.y + 0.55, CO.z), lamp: v3(LX, 3.95, 0.4), socket: v3(SX, SY + 1, -3.9), minus: v3(PS.x - 0.5, 0.3, PS.z + 1.4) } as Record<string, THREE.Vector3>,
    setU(x: number) { U = x; }, setR(x: Res) { R = x; }, u: () => uS, i: () => amps(uS, +R),
    plugIn() { boom = 0; }, reset() { boom = -1; }, blown: () => boom > 1.5,
    update(t: number, dt: number, f: Fx) {
      uS += (U - uS) * Math.min(1, dt * 5); if (Math.abs(U - uS) < 0.01) uS = U; const I = amps(uS, +R); iS += (I - iS) * Math.min(1, dt * 6);
      draw(uS.toFixed(1).replace('.', ',')); knob.rotation.z = 2.2 - (uS / 12) * 4.4; ndl.rotation.z = Math.PI * 0.28 - (Math.min(3.05, iS) / 3) * Math.PI * 0.56 + (iS > 0.02 ? Math.sin(t * 9) * 0.003 : 0);
      const G = glow(uS, +R); coilM.emissiveIntensity = G * 2.6; coilL.intensity = G * 16; for (const k of rs) coils[k].visible = k === R;
      const P = paths[R], len = (P as THREE.Vector3[] & { len?: number }).len!; ph = (ph + (I * 1.5 * dt) / len) % 1; for (let i = 0; i < NE; i++) { const q = P[Math.floor((((i / NE + ph) % 1) * 1399))]; q.toArray(el.pos, i * 3); el.size[i] = 0.17; el.alpha[i] = 0.9; } el.mat.uniforms.k.value = f.el || 0; el.obj.visible = (f.el || 0) > 0.02; el.flush();
      const gk = f.graph || 0; gr.visible = gk > 0.02; gr.scale.setScalar(0.9 + gk * 0.1); (pane.material as THREE.MeshBasicMaterial).opacity = gk; for (const k in gl) (gl[k].material as THREE.MeshBasicMaterial).opacity = gk * (k === R ? 1 : 0.28); dot.position.set(px(uS), py(Math.min(3, I)), 0.07); (dot.material as THREE.MeshBasicMaterial).opacity = gk;
      // розеткаға қосу: штепсель 1,2 с-та кіреді, сосын жарқ етіп, қыл үзіледі
      if (boom >= 0) boom += dt; const q = boom < 0 ? 0 : Math.min(1, boom / 1.2), e = q * q * (3 - 2 * q); pg = e; plug.position.lerpVectors(out, inn, e); plug.position.y += Math.sin(e * Math.PI) * 0.6; plug.rotation.set(0, (1 - e) * -0.9, 0); if (pg !== lastP) { lay(e); lastP = pg; }
      const b = boom - 1.2, fl = b > 0 ? Math.min(1, b / 0.05) * Math.exp(-Math.max(0, b - 0.12) * 5) : 0, dead = b > 0.16; whole.visible = !dead; b1.visible = b2.visible = dead; fm.emissiveIntensity = fl * 14 + (dead ? Math.exp(-b * 1.4) * 2 : 0); fm.emissive.set(dead ? '#ff5a1a' : '#fff0d0'); bl.intensity = fl * 420; bm.uniforms.k.value = 0.8 + fl * 2.4; (soot.material as THREE.MeshBasicMaterial).opacity = dead ? Math.min(0.5, (b - 0.16) * 0.6) : 0;
      sp.forEach((p, i) => { p.l += dt * 0.28; if (p.l > 1) { p.l -= 1; p.a = Math.random() * 6; } const l = p.l; smoke.pos.set([LX + Math.sin(p.a + l * 4) * 0.35 * l, 3.7 + l * 3, 0.4 + Math.cos(p.a + l * 3) * 0.3 * l], i * 3); smoke.size[i] = 0.25 + l * 1.4; smoke.alpha[i] = dead ? Math.sin(Math.PI * l) * 0.12 * Math.min(1, b) * Math.max(0.25, Math.exp(-b * 0.12)) : 0; }); smoke.flush();
    },
  };
}

/* Сымның іші: мыс иондары орнында, еркін электрондар ретсіз қозғалады, ток жүргенде солға қарай ығысады */
export function buildWire() {
  const g = new THREE.Group(), o = new THREE.Object3D(), A = 2.1, ions: V3[] = []; for (let x = -7; x <= 7; x++) for (let y = -1; y <= 1; y++) for (let z = -3; z <= 0; z++) { ions.push([x * A, y * A, z * A]); }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 24, 16), std('#e08a4a', 0.32, 0.35, { emissive: '#7a2c08', emissiveIntensity: 0.5 }), ions.length); im.frustumCulled = false; g.add(im); const ph = ions.map(() => rnd() * 6.28);
  const N = 260, em = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#4fd0ff').multiplyScalar(1.7) }), N); em.frustumCulled = false; g.add(em);
  const tr = new Dots(N * 5, true, 0.9); for (let i = 0; i < N * 5; i++) { tr.col.set([0.2, 0.6, 1.2], i * 3); tr.size[i] = 0.2 - (i % 5) * 0.028; tr.alpha[i] = 0.32 - (i % 5) * 0.06; } g.add(tr.obj);
  const rv = () => (rnd() - 0.5) * 2, es = Array.from({ length: N }, () => ({ p: v3(rv() * 13, rv() * 2.9, -2.3 + rv() * 3.3), v: v3(rv(), rv(), rv()).normalize().multiplyScalar(2.6), n: rnd(), h: [] as THREE.Vector3[] }));
  const tube = mesh(new THREE.CylinderGeometry(4.6, 4.6, 40, 48, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7a3414', side: THREE.BackSide, roughness: 0.6, metalness: 0.4 }), 0, 0, -2.4, false); g.add(tube);
  const l1 = new THREE.PointLight('#ffb27a', 90, 26, 1.6); l1.position.set(3, 3, 3.5); const l2 = new THREE.PointLight('#5f9dff', 70, 24, 1.6); l2.position.set(-6, -2.5, 3); g.add(l1, l2);
  const am = new THREE.MeshBasicMaterial({ color: '#7fdcff', transparent: true, depthTest: false }), ar = new THREE.Group(); ar.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 12).rotateZ(Math.PI / 2), am)); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 16).rotateZ(Math.PI / 2), am); hd.position.x = -1.35; ar.add(hd); ar.position.set(1.7, -1.05, 1.2); ar.children.forEach((c) => { c.renderOrder = 9; }); g.add(ar);
  let on = false, d = 0;
  return {
    group: g, dots: [tr], bg: '#160a06', env: 0.35, ambient: ['#ffb088', 0.4] as [string, number], fog: ['#1c0c07', 6, 20] as [string, number, number], door: [[0.5, 0, 13], [0, 0, 0]] as [V3, V3],
    anchors: { ion: v3(2.1, 0.32, 0), drift: v3(1.7, -0.95, 1.2) } as Record<string, THREE.Vector3>, flow(x: boolean) { on = x; },
    update(t: number, dt: number) {
      d += ((on ? 1 : 0) - d) * Math.min(1, dt * 2.2); am.opacity = d;
      ions.forEach((p, i) => { o.position.set(p[0] + Math.sin(t * 8 + ph[i]) * 0.035, p[1] + Math.sin(t * 9 + ph[i] * 2) * 0.035, p[2] + Math.cos(t * 8.5 + ph[i]) * 0.035); o.scale.setScalar(1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true;
      es.forEach((e, i) => { e.n -= dt; if (e.n < 0) { e.n = 0.25 + Math.random() * 0.5; e.v.set(rv(), rv(), rv()).normalize().multiplyScalar(2.6); } e.p.addScaledVector(e.v, dt); e.p.x -= d * 1.9 * dt; // ығысу көрінуі үшін үлкейтілген
        if (e.p.x < -13) { e.p.x += 26; e.h = []; } if (e.p.x > 13) { e.p.x -= 26; e.h = []; } if (Math.abs(e.p.y) > 3) e.v.y = -Math.sign(e.p.y) * Math.abs(e.v.y); if (e.p.z > 1.2) e.v.z = -Math.abs(e.v.z); if (e.p.z < -5.8) e.v.z = Math.abs(e.v.z);
        o.position.copy(e.p); o.updateMatrix(); em.setMatrixAt(i, o.matrix); e.h.unshift(e.p.clone()); if (e.h.length > 11) e.h.length = 11; for (let k = 0; k < 5; k++) (e.h[Math.min(e.h.length - 1, k * 2 + 1)] || e.p).toArray(tr.pos, (i * 5 + k) * 3); }); em.instanceMatrix.needsUpdate = true; tr.flush();
    },
  };
}
