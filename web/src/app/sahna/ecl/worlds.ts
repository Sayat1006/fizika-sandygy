import * as THREE from 'three';
import type { Fx, V3 } from '../engine';
import { NOISE, box, canvasTex, lathe, mesh, rnd, std, wood } from '../gfx';
import { COVER, earthBall, moonBall, stars, sunBall, type Shade } from '../sky';
import { EARTH_R, MOON_R, ORBIT, SUN_R, SUN_X, TILT, covered, umbra } from './physics';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ── Ғарыш: Күн, Жер, Ай. phi = 0 — Ай Күн мен Жердің арасында, π — Жердің артында */
export function buildSys() {
  const g = new THREE.Group(), S = v3(SUN_X, 0, 0), E = v3(0, 0, 0), M = v3(-ORBIT, 0, 0), st = stars(); g.add(st.obj);
  const sun = sunBall(SUN_R); sun.g.position.copy(S); g.add(sun.g);
  const eS: Shade = { S, Rs: SUN_R, B: M, Rb: MOON_R }, mS: Shade = { S, Rs: SUN_R, B: E, Rb: EARTH_R }, earth = earthBall(EARTH_R, eS), moon = moonBall(MOON_R, mS); g.add(earth.m, moon.m);
  const ringM = new THREE.MeshBasicMaterial({ color: '#7f9fd8', transparent: true, opacity: 0.5 }), tilt = new THREE.Group(); tilt.add(mesh(new THREE.TorusGeometry(ORBIT, 0.014, 8, 200).rotateX(Math.PI / 2), ringM, 0, 0, 0, false)); g.add(tilt);
  const plane = mesh(new THREE.RingGeometry(EARTH_R + 0.4, ORBIT + 0.8, 90).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a78d8', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, false); g.add(plane);
  // көлеңке конустары: толық (тарылады) және жартылай (кеңейеді)
  const cone = (c: string, k: number) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, k: { value: 0 } }, vertexShader: 'varying float u;varying vec3 n,v;void main(){u=position.x;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: `uniform vec3 c;uniform float k;varying float u;varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,k*${k.toFixed(2)}*(.25+f*f)*(1.-u*.75));}` }); const x = new THREE.Mesh(new THREE.BufferGeometry(), m); x.frustumCulled = false; g.add(x); return { x, m }; };
  const cu = cone('#7aa0ff', 0.42), cp = cone('#4a68b8', 0.3), tube = (r0: number, r1: number) => { const q = new THREE.CylinderGeometry(r1, r0, 1, 64, 1, true); q.translate(0, 0.5, 0); q.rotateZ(-Math.PI / 2); return q; };
  const lenM = umbra(MOON_R, -SUN_X - ORBIT), lenE = Math.min(16, umbra(EARTH_R, -SUN_X)); const gm = [tube(MOON_R, 0), tube(MOON_R, MOON_R + (SUN_R + MOON_R) * 5 / (-SUN_X - ORBIT))], ge = [tube(EARTH_R, EARTH_R * (1 - lenE / umbra(EARTH_R, -SUN_X))), tube(EARTH_R, EARTH_R + (SUN_R + EARTH_R) * 9 / -SUN_X)];
  let phi = 0.5, sP = 0.5, inc = 0, sI = 0, run = false, lunar = false;
  return {
    group: g, dots: [st], bg: '#02030a', door: [[-1, 2, 20], [0, 0, 0]] as [V3, V3],
    anchors: { moon: v3(0, 0, 0), earth: v3(0, EARTH_R + 0.1, 0), sun: v3(SUN_X, SUN_R * 0.6, 2), spot: v3(0, 0, 0), half: v3(0, 0, 0), plane: v3(2.2, 0, 4.6) } as Record<string, THREE.Vector3>,
    setPhi(x: number, now = false) { phi = x; run = false; if (now) sP = x; }, setTilt(x: boolean) { inc = x ? TILT : 0; }, spin(x: boolean) { run = x; }, setLunar(x: boolean) { lunar = x; }, phi: () => sP,
    update(t: number, dt: number, f: Fx, cam: THREE.Camera) {
      sun.update(t, cam); earth.u.t.value = t; earth.m.rotation.y = 2.2 + t * 0.03; if (run) { phi = (phi + dt * 0.7) % (Math.PI * 2); sP = phi; } sP += (phi - sP) * Math.min(1, dt * 5); sI += (inc - sI) * Math.min(1, dt * 2.5);
      const c = Math.cos(sP), s = Math.sin(sP); M.set(-ORBIT * c, 0, ORBIT * s).applyAxisAngle(v3(0, 0, 1), sI); moon.m.position.copy(M); moon.m.rotation.y = -sP; tilt.rotation.z = sI;
      this.anchors.moon.set(M.x, M.y + MOON_R + 0.08, M.z); (plane.material as THREE.MeshBasicMaterial).opacity = (f.tilt || 0) * 0.16; ringM.opacity = 0.18 + 0.4 * (f.orbit || 0);
      const B = lunar ? E : M, d = B.clone().sub(S).normalize(), q = new THREE.Quaternion().setFromUnitVectors(v3(1, 0, 0), d), L = lunar ? lenE : Math.min(lenM, 5.6), G = lunar ? ge : gm;
      cu.x.geometry = G[0]; cp.x.geometry = G[1]; for (const [k, l] of [[cu, L], [cp, lunar ? 9 : 5]] as const) { k.x.position.copy(B); k.x.quaternion.copy(q); k.x.scale.set(l, 1, 1); k.m.uniforms.k.value = f.cone || 0; }
      // Ай көлеңкесінің Жерге түскен жері
      const hit = new THREE.Ray(M, M.clone().sub(S).normalize()).intersectSphere(new THREE.Sphere(E, EARTH_R), v3(0, 0, 0)); if (hit) { this.anchors.spot.copy(hit); this.anchors.half.copy(hit).add(v3(0.05, -0.62, 0.15)).setLength(EARTH_R); }
    },
  };
}

/* ── Жерден қарағанда: дала, киіз үй, аспандағы Күн мен Ай дискісі */
export function buildGround() {
  const g = new THREE.Group(), u = { d: { value: 2.4 }, k: { value: 0 }, t: { value: 0 }, red: { value: 0 }, asp: { value: 1 } }, C = v3(2.4, 9.5, -60), R = 3.1;
  const sky = mesh(new THREE.PlaneGeometry(260, 130), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...u, C: { value: C }, R: { value: R } }, vertexShader: 'varying vec3 P;void main(){vec4 q=modelMatrix*vec4(position,1.);P=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `${NOISE} uniform float d,k,t,red,R;uniform vec3 C;varying vec3 P;void main(){vec2 q=(P.xy-C.xy)/R;float r=length(q),y=clamp((P.y+2.)/34.,0.,1.),dark=smoothstep(.55,1.,k);
     vec3 day=mix(vec3(.62,.78,.93),vec3(.13,.36,.74),y),tw=mix(vec3(.95,.45,.18),vec3(.02,.035,.12),smoothstep(0.,.32,y));vec3 c=mix(day*(1.-.45*k),tw*.75,dark);
     vec2 s=P.xy*.55,i=floor(s);float h=h31(vec3(i,3.));vec2 o=fract(s)-.5-(vec2(h31(vec3(i,5.)),h31(vec3(i,8.)))-.5)*.7;c+=vec3(.9,.95,1.)*step(.9,h)*smoothstep(.1,.02,length(o))*max(dark,red)*(.4+h);
     float tot=smoothstep(.985,1.,k),a=atan(q.y,q.x);float m=length(q-vec2(d,d*.12));float sun=smoothstep(1.02,.985,r),mo=smoothstep(1.05,1.015,m);
     vec3 glow=vec3(1.,.82,.5)*(exp(-(r-1.)*1.5)*.55+exp(-(r-1.)*.35)*.2)*(1.-k)*step(1.,r);
     float ray=.55+.9*pow(n3(vec3(cos(a)*2.4,sin(a)*2.4,2.)),1.5);vec3 cor=vec3(.85,.93,1.)*exp(-max(0.,r-1.)*(2.6/ray))*1.1*tot*step(1.,r+.03);cor+=vec3(1.,.25,.3)*smoothstep(.05,0.,abs(r-1.03))*tot*step(.62,n3(vec3(a*3.,1.,1.)))*1.4;
     vec3 S=c+glow+cor;S=mix(S,vec3(2.1,1.75,1.05)*(1.1-.25*r*r),sun*(1.-mo));S=mix(S,mix(c*.96,vec3(.012,.014,.03),max(tot,sun)),mo*mix(max(sun,.0),1.,tot));S+=vec3(2.6)*exp(-length(q-vec2(-.96,.28))*7.)*smoothstep(.955,.985,k)*(1.-tot);
     // түн: толған Ай Жер көлеңкесіне кіреді
     vec3 n=mix(vec3(.05,.08,.2),vec3(.008,.012,.045),y);n+=vec3(.9,.95,1.)*step(.9,h)*smoothstep(.1,.02,length(o))*(.3+h*.7);float cr=fbm(vec3(q*1.7,4.)),e=smoothstep(2.9,2.3,length(q-vec2(d*1.9,d*.4)));vec3 mc=mix(vec3(1.,.97,.9),vec3(.62,.17,.06),smoothstep(.0,1.,e))*mix(1.,.62,e)*(.55+.75*smoothstep(.3,.65,cr))*sqrt(max(0.,1.-r*r*.55));
     n+=mix(vec3(.6,.7,1.),vec3(.6,.15,.05),e)*exp(-max(0.,r-1.)*1.3)*.22;n=mix(n,mc,sun);gl_FragColor=vec4(mix(S,n,red),1.);}` }), 0, 40, -70, false); g.add(sky);
  const hills = (z: number, h: number, c: string, s: number) => { const q = new THREE.PlaneGeometry(200, h * 2, 160, 1), p = q.attributes.position; for (let i = 0; i <= 160; i++) p.setY(i, h * (0.45 + 0.3 * Math.sin(i * 0.11 + s) + 0.2 * Math.sin(i * 0.29 + s * 2) + 0.06 * Math.sin(i * 0.9 + s))); const m = new THREE.MeshBasicMaterial({ color: c }); const x = mesh(q, m, 0, -1, z, false); g.add(x); return m; };
  const cols: [THREE.MeshBasicMaterial, THREE.Color, THREE.Color][] = [[hills(-52, 5, '#6f88a8', 1), new THREE.Color('#6d88ac'), new THREE.Color('#10142a')], [hills(-38, 2.6, '#5e7d52', 4), new THREE.Color('#62804f'), new THREE.Color('#0b0e1a')]];
  const gm = std('#8c9a4c', 0.95); g.add(mesh(new THREE.PlaneGeometry(200, 60).rotateX(-Math.PI / 2), gm, 0, -1, -10));
  const felt = std('#f3ead8', 0.9), band = std('#b5482c', 0.8), wd = std('#8a5a34', 0.7), yurt = new THREE.Group(); yurt.position.set(-1.2, -1, -14); g.add(yurt);
  yurt.add(mesh(new THREE.CylinderGeometry(2.6, 2.7, 1.9, 48), felt, 0, 0.95, 0), mesh(lathe([[2.75, 1.85], [2.35, 2.5], [1.5, 3.1], [0.6, 3.45], [0.5, 3.5], [0, 3.52]], 48), felt, 0, 0, 0), mesh(new THREE.CylinderGeometry(2.66, 2.68, 0.3, 48), band, 0, 1.7, 0), box(1.1, 1.6, 0.16, wd, 0.6, 0.8, 2.72), box(0.9, 1.4, 0.18, band, 0.6, 0.76, 2.74));
  // бақылаушылар қорғаныш көзілдірікпен
  const men: THREE.Group[] = []; [['#2f6fd0', 3.4, 1], ['#d8553a', 4.5, 0.86], ['#e2a52c', 5.4, 0.72]].forEach(([c, x, s]) => { const m = new THREE.Group(); m.position.set(x as number, -1, -9); m.scale.setScalar(s as number); m.add(mesh(new THREE.CapsuleGeometry(0.34, 0.85, 8, 20), std(c as string, 0.7), 0, 1.15, 0), mesh(new THREE.SphereGeometry(0.29, 28, 20), std('#c98d62', 0.6), 0, 2.15, 0), mesh(new THREE.SphereGeometry(0.31, 28, 20, 0, 7, 0, 1.5), std('#1c1714', 0.8), 0, 2.2, 0.06)); for (const q of [-0.16, 0.16]) m.add(mesh(new THREE.CapsuleGeometry(0.13, 0.5, 6, 12), std('#22283a', 0.8), q, 0.35, 0)); m.rotation.y = Math.PI - 0.12; g.add(m); men.push(m); });
  const key = new THREE.DirectionalLight('#fff0d0', 2.6); key.position.set(6, 12, 6); const amb = new THREE.HemisphereLight('#a8c8f0', '#5c6a34', 1); g.add(key, amb);
  let d = 2.4, sD = 2.4, night = false;
  return {
    group: g, bg: '#0a1226', shadows: 'live' as const, minY: 0.2, door: [[0.4, 2.4, 8], [1.6, 6, -40]] as [V3, V3], anchors: { sky: v3(2.4, 13.4, -60), glasses: v3(4.6, 1.75, -9) } as Record<string, THREE.Vector3>,
    set(x: number, now = false) { d = x; if (now) sD = x; }, setNight(x: boolean) { night = x; }, part: () => covered(sD, 1.03),
    update(t: number, dt: number) { sD += (d - sD) * Math.min(1, dt * 4); const k = night ? 1 : covered(sD, 1.03); u.d.value = sD; u.k.value = k; u.t.value = t; u.red.value = night ? 1 : 0; const q = 1 - THREE.MathUtils.smoothstep(k, 0.5, 1) * 0.96; key.intensity = 2.6 * q * (1 - 0.35 * k); amb.intensity = 0.12 + 0.9 * q * (1 - 0.3 * k); for (const [m, a, b] of cols) m.color.lerpColors(b, a, q); },
  };
}

/* ── Көлеңке бөлмесі: шам, доп, қабырға. Қабырғадағы көлеңке шейдерде есептеледі */
export const LB = { lamp: v3(-4.2, 2, 0), ball: v3(0, 2, 0), wall: 3.6, br: 0.72 };
export function buildRoom() {
  const g = new THREE.Group(), S = LB.lamp, u = { S: { value: S }, Rs: { value: 0.05 }, B: { value: LB.ball }, Rb: { value: LB.br } };
  const lit = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 P,n;void main(){vec4 q=modelMatrix*vec4(position,1.);P=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `${COVER} uniform vec3 S,B,c;uniform float Rs,Rb;varying vec3 P,n;void main(){vec3 l=S-P;float D=length(l),k=1.-cover(P,S,Rs,B,Rb);float d=abs(dot(normalize(n),l/D));gl_FragColor=vec4(c*(vec3(1.,.86,.66)*k*d*26./(D*D+6.)+vec3(.018,.024,.05)),1.);}` })); m.position.set(x, y, z); g.add(m); return m; };
  lit(new THREE.PlaneGeometry(16, 9, 1, 1).rotateY(-Math.PI / 2), '#e9e4da', LB.wall, 3.2, 0); lit(new THREE.PlaneGeometry(22, 16).rotateX(-Math.PI / 2), '#7a5234', -4, -0.6, 0); lit(new THREE.PlaneGeometry(22, 9), '#4a5a86', -7.4, 3.2, -6);
  const w = std('#ffffff', 0.5, 0, { map: wood('#8a5a34', '#371c0b') }); for (const [x, h] of [[S.x, 1.4], [0, 1.05]]) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 14), std('#c9ced6', 0.3, 0.9), x, h / 2 - 0.4, 0), mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.16, 36), w, x, -0.5, 0));
  g.add(mesh(new THREE.SphereGeometry(LB.br, 56, 40), std('#d8553a', 0.55), 0, 2, 0)); for (const r of [0, Math.PI / 2]) g.add(mesh(new THREE.TorusGeometry(LB.br * 1.003, 0.018, 8, 80).rotateY(r), std('#2a1712', 0.8), 0, 2, 0, false));
  const lamp = mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdf9e').multiplyScalar(1.9) }), S.x, S.y, S.z, false); g.add(lamp); const pl = new THREE.PointLight('#ffdca0', 40, 30, 1.6); pl.position.copy(S); g.add(pl);
  // шеткі сәулелер: көздің екі шетінен доптың екі шетіне
  const rm = [new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd27a').multiplyScalar(1.3), transparent: true }), new THREE.MeshBasicMaterial({ color: '#7fb0ff', transparent: true })], ry = [0, 1, 2, 3].map((i) => { const m = mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8).rotateZ(Math.PI / 2).translate(0.5, 0, 0), rm[i >> 1], 0, 0, 0, false); g.add(m); return m; });
  let r = 0.05, sr = 0.05;
  return {
    group: g, bg: '#080b16', env: 0.1, door: [[-3, 3.4, 14], [0, 2, 0]] as [V3, V3], anchors: { full: v3(LB.wall, 2, 0), half: v3(LB.wall, 3.9, 0), src: v3(S.x, 3, 0) } as Record<string, THREE.Vector3>, setR(x: number) { r = x; }, r: () => sr,
    update(_t: number, dt: number) {
      sr += (r - sr) * Math.min(1, dt * 6); u.Rs.value = sr; lamp.scale.setScalar(Math.max(0.07, sr)); const D = LB.ball.x - S.x, W = LB.wall - S.x; this.anchors.src.y = 2.15 + Math.max(0.07, sr); const pen = LB.br + ((LB.br + sr) * (W - D)) / D, um = LB.br + ((LB.br - sr) * (W - D)) / D; this.anchors.half.y = 2 + (pen + um) / 2;
      ry.forEach((m, i) => { const s = i % 2 ? 1 : -1, cross = i > 1, y0 = 2 + (cross ? -s : s) * sr, y1 = 2 + s * LB.br, k = (y1 - y0) / D, b = v3(W, k * W, 0); m.position.set(S.x, y0, 0); m.quaternion.setFromUnitVectors(v3(1, 0, 0), b.clone().normalize()); m.scale.set(b.length(), 1, 1); });
    },
  };
}

/* ── Есеп: адам мен ағаштың көлеңкесі. 1 бірлік = 1 м, көлеңке ұзындығы: биіктік · 2 / 1,6 */
export function buildTree() {
  const g = new THREE.Group(), grass = canvasTex(512, 512, (c) => { c.fillStyle = '#7f9a48'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? '#6b8639' : '#98ae5c'; c.globalAlpha = 0.35; c.fillRect(rnd() * 512, rnd() * 512, 2, 5); } }, 14, 14);
  g.add(mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), std('#ffffff', 0.95, 0, { map: grass })));
  const bark = std('#6a4a30', 0.9), leaf = [std('#3f7a35', 0.85), std('#4f8d3e', 0.85), std('#35692e', 0.85)], tr = new THREE.Group(); g.add(tr); tr.add(mesh(new THREE.CylinderGeometry(0.22, 0.36, 5, 16), bark, 0, 2.5, 0)); for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, h = 4.2 + rnd() * 4, r = (1 - Math.abs(h - 5.6) / 4.4) * 2.1 * Math.sqrt(rnd()); tr.add(mesh(new THREE.IcosahedronGeometry(0.75 + rnd() * 0.45, 2), leaf[i % 3], Math.cos(a) * r, h, Math.sin(a) * r)); } tr.add(mesh(new THREE.IcosahedronGeometry(0.9, 2), leaf[1], 0, 8.7, 0));
  const man = new THREE.Group(); man.position.set(5.2, 0, 3.4); g.add(man); man.add(mesh(new THREE.CapsuleGeometry(0.2, 0.45, 8, 18), std('#2f6fd0', 0.7), 0, 0.98, 0), mesh(new THREE.SphereGeometry(0.15, 24, 18), std('#c98d62', 0.6), 0, 1.45, 0)); for (const q of [-0.1, 0.1]) man.add(mesh(new THREE.CapsuleGeometry(0.075, 0.6, 6, 12), std('#22283a', 0.8), q, 0.38, 0));
  const sun = new THREE.DirectionalLight('#fff0cc', 3.2); sun.position.set(-20 * 1.25, 20, 0); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.far = 90; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.target.position.set(4, 0, 0); sun.position.x += 4; g.add(sun, sun.target, new THREE.HemisphereLight('#b8d6ff', '#6b7a3c', 1.3));
  const lm = new THREE.MeshBasicMaterial({ color: '#ffb25c' }), bar = (x: number, z: number, l: number) => { g.add(mesh(new THREE.BoxGeometry(l, 0.03, 0.07), lm, x + l / 2, 0.04, z, false)); for (const q of [0, l]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.5), lm, x + q, 0.04, z, false)); }; bar(0, 2.6, 12); bar(5.2, 4.3, 2);
  return { group: g, bg: '#9cc4ea', fog: ['#b4d2ee', 40, 120] as [string, number, number], shadows: 'live' as const, door: [[6, 6, 26], [4, 3, 0]] as [V3, V3], anchors: { tree: v3(0, 9.6, 0), man: v3(5.2, 1.62, 3.4), sh1: v3(9, 0.1, 2.6), sh2: v3(6.2, 0.1, 4.3) } as Record<string, THREE.Vector3>, update() { /* тұрақты сахна */ } };
}
