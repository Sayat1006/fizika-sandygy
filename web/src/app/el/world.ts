import * as THREE from 'three';
import type { Shot, Stage, V3, World } from '../sahna/engine';
import { Dots, NOISE, canvasTex, lathe, mesh, rnd, std } from '../sahna/gfx';
import { type Site, TOP, build, newMats } from './kinds';
import { LAYOUTS, ROAD, type Place } from './route';

export interface ElApi { set(n: number): void; stop(i: number): THREE.Vector3 }
const C = (h: string) => new THREE.Color(h), cl = (x: number) => Math.min(1, Math.max(0, x)), sm = (a: number, b: number, x: number) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const near = (x: number, z: number, p: readonly [number, number], rx: number, rz = rx) => Math.hypot((x - p[0]) / rx, (z - p[1]) / rz);

export function makeEl(places: Place[], total: number): Stage<ElApi> {
  const { spots: SPOTS, edges: EDGES, right: RIGHT } = LAYOUTS[places.length], lk = places.findIndex((p) => p.kind === 'lake'), lb = lk === places.length - 1, LAKE = lk < 0 ? null : ([SPOTS[lk][0], SPOTS[lk][1] - (lb ? 1 : 0), lb ? 8.4 : 4.6, lb ? 4.4 : 2.5] as const), lake = (x: number, z: number, m = 0) => (LAKE ? near(x, z, [LAKE[0], LAKE[1]], LAKE[2] + m, LAKE[3] + m) : 9), hill = (i: number) => i === RIGHT && places[i].kind === 'storm', mound = (i: number) => places[i].kind === 'mills';
  const group = new THREE.Group(), tick: ((t: number, dt: number) => void)[] = [];
  // ── жол мен аялдамалар
  const curve = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z))), N = 480, line = curve.getSpacedPoints(N);
  const uOf = ([x, z]: readonly [number, number]) => { let b = 0, d = 1e9; line.forEach((p, i) => { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; b = i; } }); return b / N; };
  const e = EDGES.map(uOf), stops: THREE.Vector3[] = [], at = (u: number) => line[Math.round(cl(u) * N)];
  { // мекеннің жолдағы үлесі: жартысы орнына, жартысы сабақ санына қарай — шамдар тығыз тұрмасын
    const W = places.map((p) => p.to - p.from + 4), S = W.reduce((a, b) => a + b, 0); let c = 0; const u = [0, ...W.map((w) => (c += w) / S)]; for (let i = 1; i < e.length - 1; i++) e[i] = e[i] * 0.72 + (e[0] + (e[e.length - 1] - e[0]) * u[i]) * 0.28;
  }
  places.forEach((p, k) => { const n = p.to - p.from + 1; for (let i = 0; i < n; i++) stops.push(at(e[k] + (e[k + 1] - e[k]) * ((i + 0.5) / n)).clone()); });
  const roadD = (x: number, z: number) => { let d = 1e9; for (let i = 0; i <= N; i += 6) d = Math.min(d, Math.hypot(line[i].x - x, line[i].z - z)); return d; };
  const H = (x: number, z: number) => {
    const flat = Math.min(sm(0.8, 5, roadD(x, z)), ...SPOTS.map((s, i) => (hill(i) || mound(i) ? 1 : sm(0.75, 1.6, near(x, z, s, 4.6, 3.2)))));
    let h = (noise(x * 0.16, z * 0.16) * 1.5 + noise(x * 0.42 + 9, z * 0.42) * 0.5 - 0.35) * flat;
    SPOTS.forEach((s, i) => { if (hill(i)) h += 2.1 * (1 - sm(0, 1, near(x, z, s, 4.6, 3.6))); else if (mound(i)) h += (i === RIGHT ? 0.6 : 1.5) * (1 - sm(0, 1, near(x, z, s, 8.5, 4.2))) * sm(0.6, 2.4, roadD(x, z)); });
    const m = sm(-13.5, -25, z); h += m * (5.2 + noise(x * 0.13 + 3, z * 0.13) * 9 + noise(x * 0.37, z * 0.37 + 5) * 3.2 + noise(x * 0.9, z * 0.9) * 1) * (0.55 + 0.45 * sm(3, 22, Math.abs(x + 1)));
    h += sm(27, 44, Math.abs(x)) * 3.5 * noise(x * 0.2, z * 0.2);
    return h - 1.5 * (1 - sm(0.72, 1.12, lake(x, z)));
  };
  // ── жер: әр нүкте өзіне жақын аялдамаға жеткенде оянады
  const g = new THREE.PlaneGeometry(116, 80, 190, 131).rotateX(-Math.PI / 2).translate(0, 0, 0), P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) + (hash(i, 1) - 0.5) * 0.35, z = P.getZ(i) + (hash(i, 2) - 0.5) * 0.35; P.setXYZ(i, x, H(x, z), z); }
  const geo = g.toNonIndexed(); geo.computeVertexNormals(); const Q = geo.attributes.position as THREE.BufferAttribute, col = new Float32Array(Q.count * 3), A = new Float32Array(Q.count), day = new Float32Array(Q.count * 3), night = new Float32Array(Q.count * 3), c = C('#fff');
  for (let i = 0; i < Q.count; i += 3) {
    const x = (Q.getX(i) + Q.getX(i + 1) + Q.getX(i + 2)) / 3, y = (Q.getY(i) + Q.getY(i + 1) + Q.getY(i + 2)) / 3, z = (Q.getZ(i) + Q.getZ(i + 1) + Q.getZ(i + 2)) / 3, n = noise(x * 0.3 + 40, z * 0.3), j = hash(x, z) * 0.1 - 0.05;
    let b = 0, d = 1e9; stops.forEach((s, k) => { const q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; b = k; } });
    c.set('#6f9a3c').lerp(C('#d3b052'), sm(0.35, 0.75, n)); const r = roadD(x, z); if (r < 0.62) c.set('#d8b98a'); else if (r < 0.95) c.lerp(C('#d8b98a'), 0.35);
    SPOTS.forEach((s, i) => { const q = places[i].kind; if (q === 'heat' && near(x, z, s, 5, 3.6) < 1) c.lerp(C('#eef3f8'), 0.75); if (q === 'ice' && near(x, z, s, 4.6, 3) < 1) c.lerp(C('#a9d3e6'), 0.6); if ('base rocket plant atom scale radio dish'.includes(q) && near(x, z, s, 4.4, 2.6) < 1) c.lerp(C('#c9bda4'), 0.5); });
    if (lake(x, z) < 1.1) c.set('#cdb27a'); if (y > 3 && z < -13) c.set('#8d7a8f').lerp(C('#6d6f86'), n); if (y > 7.4 + n * 2 && z < -13) c.set('#f6f3f4');
    c.offsetHSL(0, 0, j); const nt = c.clone().lerp(C('#28345e'), 0.8).multiplyScalar(0.72);
    for (let k = 0; k < 3; k++) { A[i + k] = b + Math.min(6, d * 0.25); c.toArray(day, (i + k) * 3); nt.toArray(night, (i + k) * 3); }
  }
  const cattr = new THREE.BufferAttribute(col, 3); geo.setAttribute('color', cattr); const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); land.receiveShadow = true; land.castShadow = true; group.add(land);
  const paint = (n: number) => { for (let i = 0; i < Q.count; i++) { const k = sm(-2.5, 1.5, n - A[i] + 0.8); for (let q = i * 3; q < i * 3 + 3; q++) col[q] = night[q] + (day[q] - night[q]) * k; } cattr.needsUpdate = true; };
  // ── аспан мен шаңырақ-күн
  const su = { d: { value: 0 }, t: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: su, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${NOISE} uniform float d,t;varying vec3 p;void main(){vec3 q=normalize(p);float y=q.y;float s=max(0.,dot(q,normalize(vec3(0.,mix(-.08,.1,d),-1.))));
     vec3 a=mix(vec3(.1,.08,.26),vec3(.012,.02,.09),smoothstep(-.05,.34,y)),b=mix(vec3(1.1,.42,.2),vec3(.2,.14,.45),smoothstep(-.06,.2,y)),e=mix(vec3(1.,.78,.5),vec3(.22,.45,.82),smoothstep(-.05,.26,y));
     vec3 c=d<.5?mix(a,b,smoothstep(0.,.5,d)):mix(b,e,smoothstep(.5,1.,d));c+=vec3(1.,.55,.2)*pow(s,14.)*mix(.18,.55,d);
     float st=step(.9975,h31(floor(q*190.)))*smoothstep(.02,.2,y);c+=st*(1.-smoothstep(.1,.6,d))*(.6+.4*sin(t*2.+q.x*90.));
     float cl=smoothstep(.55,.8,fbm(vec3(q.x*3.+t*.01,y*16.,q.z*2.)))*smoothstep(0.,.1,y)*smoothstep(.4,.12,y);c=mix(c,mix(vec3(.16,.13,.32),vec3(1.2,.72,.52),smoothstep(.1,.6,d)),cl*.42);gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -10; sky.frustumCulled = false; group.add(sky); // бәрінің артында, бірінші сызылады
  const tex = canvasTex(1024, 1024, (x) => {
    x.translate(512, 512); let r = x.createRadialGradient(0, 0, 180, 0, 0, 512); r.addColorStop(0, 'rgba(255,214,120,.95)'); r.addColorStop(0.35, 'rgba(255,196,100,.35)'); r.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = r; x.fillRect(-512, -512, 1024, 1024);
    r = x.createRadialGradient(0, 0, 0, 0, 0, 210); r.addColorStop(0, '#fffdf0'); r.addColorStop(0.7, '#ffe796'); r.addColorStop(1, '#ffc945'); x.fillStyle = r; x.beginPath(); x.arc(0, 0, 212, 0, 7); x.fill();
    x.strokeStyle = '#8c2f22'; x.lineCap = 'round'; x.lineWidth = 24; x.beginPath(); x.arc(0, 0, 212, 0, 7); x.stroke(); x.lineWidth = 11;
    for (let i = 0; i < 36; i++) { const a = (i * Math.PI) / 18; x.beginPath(); x.moveTo(Math.cos(a) * 212, Math.sin(a) * 212); x.lineTo(Math.cos(a) * 262, Math.sin(a) * 262); x.stroke(); }
    for (const a of [Math.PI / 4, -Math.PI / 4]) { x.save(); x.rotate(a); for (const o of [-34, 0, 34]) { const h = Math.sqrt(212 * 212 - o * o); x.beginPath(); x.moveTo(-h, o); x.quadraticCurveTo(0, o * 1.9, h, o); x.stroke(); } x.restore(); }
  });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); sun.position.z = -80; group.add(sun);
  const hemi = new THREE.HemisphereLight('#8ea0ff', '#2a2440', 0.7), key = new THREE.DirectionalLight('#a8b8ff', 0.7), rim = new THREE.DirectionalLight('#ff9d5c', 0); key.position.set(-24, 30, 26); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05;
  Object.assign(key.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 4, far: 100 }); rim.position.set(0, 9, -60); group.add(hemi, key, rim);
  // ── ортақ бөлшектер
  const K = places.map(() => 0), { white, red, dark } = newMats(), more: Dots[] = [];
  const yurt = (door: THREE.Material) => { const o = new THREE.Group(); o.add(mesh(new THREE.CylinderGeometry(1, 1, 0.8, 28), white, 0, 0.4), mesh(lathe([[1.06, 0.78], [0.86, 1.02], [0.55, 1.28], [0.24, 1.42], [0, 1.44]], 28), std('#efe2cd', 0.85), 0, 0), mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.12, 28), red, 0, 0.76), mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.1, 20), red, 0, 1.44), mesh(new THREE.BoxGeometry(0.42, 0.58, 0.06), door, 0, 0.3, 0.99)); return o; };
  // түтін, бу
  const puff = new Dots(260, false, 1), age = new Float32Array(260).map(() => rnd()), src: { p: THREE.Vector3; k: () => number; c: string; up: number; s: number }[] = [];
  group.add(puff.obj);
  // ── мекендер
  const boxes: THREE.Group[] = [];
  const sites = places.map((_, i): Site => ({ x: SPOTS[i][0], z: SPOTS[i][1], y: H(...SPOTS[i]), wide: places.length < 8, last: i === places.length - 1, k: () => K[i], d: () => su.d.value, group: group.add(boxes[i] = new THREE.Group()) && boxes[i], H, tick, su, dots: more,
    smoke: (q, up, s, c = '#e6e6ee', k = () => K[i]) => src.push({ p: q, k: () => (boxes[i].visible ? k() : 0), c, up, s }), on: (hex, pow = 2.4) => { const m = new THREE.MeshBasicMaterial({ color: hex }), b = C(hex).multiplyScalar(pow), off = C('#1c2340'); tick.push(() => { m.color.copy(off).lerp(b, K[i]); }); return m; } }));
  sites.forEach((s, i) => build(places[i].kind, s));
  // ── шыршалар
  const ob = new THREE.Object3D();
  const spots: [number, number, number][] = []; for (let i = 0; i < 2600 && spots.length < 300; i++) { const x = (rnd() - 0.5) * 78, z = 17 - rnd() * 37, r = roadD(x, z); if (r < 1.7 || lake(x, z, 1.2) < 1 || SPOTS.some((s, k) => near(x, z, s, places.length < 8 && 'village mills'.includes(places[k].kind) ? 8 : 5.4, places[k].kind === 'village' ? 4.2 : 3.6) < 1) || noise(x * 0.22 + 7, z * 0.22) < 0.46 || H(x, z) > 6.5) continue; const front = line.some((q) => Math.abs(q.x - x) < 0.6 && z > q.z && z - q.z < 6.5); /* жолдың алдындағы ағаш аялдаманы жаппасын */ spots.push([x, z, front ? 0.34 + rnd() * 0.16 : 0.5 + rnd() * 0.75]); }
  const tree = (y: number, r: number, h: number, m: THREE.Material) => { const im = new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 7), m, spots.length); spots.forEach(([x, z, s], i) => { ob.position.set(x, H(x, z) + y * s, z); ob.rotation.set(0, x, 0); ob.scale.setScalar(s); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.castShadow = true; group.add(im); return im; };
  const tm = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.95, flatShading: true }), trees = [tree(0.75, 0.62, 1.3, tm), tree(1.45, 0.46, 1.1, tm)], ta = spots.map(([x, z]) => { let b = 0, d = 1e9; stops.forEach((s, k) => { const q = Math.hypot(s.x - x, s.z - z); if (q < d) { d = q; b = k; } }); return b; });
  const leaf = (n: number) => { ta.forEach((a, i) => { c.set('#1b2a48').lerp(C(i % 5 ? '#3f7a45' : '#6d9440'), sm(-2.5, 1.5, n - a)); trees.forEach((m) => m.setColorAt(i, c)); }); trees.forEach((m) => { m.instanceColor!.needsUpdate = true; }); };
  // ── аялдама шамдары
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 0.8, 8).translate(0, 0.4, 0), dark, total), bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 16, 12).translate(0, 0.9, 0), new THREE.MeshBasicMaterial(), total); stops.forEach((s, i) => { s.y = H(s.x, s.z); ob.position.set(s.x, s.y, s.z); ob.rotation.set(0, 0, 0); ob.scale.setScalar(1); ob.updateMatrix(); post.setMatrixAt(i, ob.matrix); bulb.setMatrixAt(i, ob.matrix); }); post.castShadow = true; post.frustumCulled = bulb.frustumCulled = false; group.add(post, bulb);
  const glow = new Dots(total, true, 1); stops.forEach((s, i) => { glow.pos.set([s.x, s.y + 0.9, s.z], i * 3); glow.size[i] = 1.7; C('#ffb24d').toArray(glow.col, i * 3); }); group.add(glow.obj);
  const lamps = (n: number) => { for (let i = 0; i < total; i++) { const k = cl(n - i); c.set('#3a4570').lerp(C('#ffc258').multiplyScalar(2.6), k); bulb.setColorAt(i, c); glow.alpha[i] = k * 0.55; } bulb.instanceColor!.needsUpdate = true; glow.flush(); };
  // ── бүгінгі сабақ: көшіп жүретін киіз үй
  const home = yurt(new THREE.MeshBasicMaterial({ color: C('#ffd27a').multiplyScalar(2.6) })), hl = new THREE.PointLight('#ffbe6a', 14, 6, 1.6); hl.position.set(0, 0.9, 1.7); home.add(hl); home.scale.setScalar(0.72); group.add(home);
  // бүркіт
  const eagle = new THREE.Group(), wing = (s: number) => { const p = new THREE.Shape(); p.moveTo(0, -0.16); p.quadraticCurveTo(s * 0.8, -0.3, s * 1.5, 0.12); p.quadraticCurveTo(s * 0.8, 0.12, 0, 0.18); const m = new THREE.Mesh(new THREE.ShapeGeometry(p).rotateX(-Math.PI / 2), std('#4a3326', 0.9, 0, { side: THREE.DoubleSide })); eagle.add(m); return m; }, wl = wing(-1), wr = wing(1); eagle.add(mesh(new THREE.CapsuleGeometry(0.1, 0.45, 6, 12).rotateX(Math.PI / 2), std('#3a281e', 0.9), 0, 0, 0)); group.add(eagle);
  const anchors: Record<string, THREE.Vector3> = { cur: new THREE.Vector3() }; places.forEach((_, i) => { const [x, z] = SPOTS[i]; anchors['p' + i] = new THREE.Vector3(x, H(x, z) + TOP[places[i].kind], z); }); stops.forEach((s, i) => { anchors['s' + i] = new THREE.Vector3(s.x, s.y + 1.35 + (i % 2 && stops[i - 1].distanceTo(s) < 1.15 ? 0.85 : 0), s.z); });

  let goal = 0, now = -1, shown = -99; const nightF = C('#171a3c'), roseF = C('#b06a72'), dayF = C('#e9c9a4'), fog = new THREE.Fog('#171a3c', 58, 165);
  const world: World = { group, dots: [puff, glow, ...more], anchors, bg: '#10142e', shadows: 'once', minY: 1.6, update(t, dt, _f, cam) {
    if (!(group.parent as THREE.Scene).fog) (group.parent as THREE.Scene).fog = fog;
    if (now < 0) now = goal; else { const v = (goal - now) * (1 - Math.exp(-dt * 2.2)); now += Math.abs(goal - now) < 0.01 ? goal - now : v; }
    const d = now / total; if (Math.abs(now - shown) > 0.03 || (now === goal && shown !== now)) { shown = now; paint(now); leaf(now); lamps(now); }
    places.forEach((p, i) => { K[i] = sm(p.from - 0.4, p.from + 1, now); });
    su.t.value = t; su.d.value = d; sun.position.y = -13 + 25 * Math.pow(d, 0.8); sun.position.x = Math.sin(d * 3) * 5; sun.lookAt(cam.position); fog.color.copy(d < 0.5 ? nightF.clone().lerp(roseF, d * 2) : roseF.clone().lerp(dayF, d * 2 - 1));
    key.color.set('#8fa2ff').lerp(C('#ffe3bd'), sm(0.15, 0.8, d)); key.intensity = 0.8 + 2.1 * sm(0.1, 0.95, d); hemi.intensity = 0.75 + 0.75 * d; hemi.color.set('#7d8eea').lerp(C('#ffe6d2'), d); hemi.groundColor.set('#2b2748').lerp(C('#8a6a4a'), d); rim.intensity = 2.4 * sm(0.1, 0.6, d); rim.position.y = 6 + 16 * d;
    for (const f of tick) f(t, dt);
    SPOTS.forEach(([x, z], i) => { boxes[i].visible = Math.hypot(cam.position.x - x, cam.position.z - z) > 7.4; }); // артқы мекенге үңілгенде алдыңғысы камераны жаппасын
    if (src.length) for (let i = 0; i < puff.n; i++) { const s = src[i % src.length]; age[i] += dt * 0.32; if (age[i] >= 1) { age[i] %= 1; puff.pos.set([s.p.x + (rnd() - 0.5) * 0.15, s.p.y, s.p.z], i * 3); } const a = age[i]; puff.pos[i * 3 + 1] += dt * s.up * (1.2 - a * 0.6); puff.pos[i * 3] += dt * 0.22 * a; puff.size[i] = s.s * (0.35 + a * 1.6); C(s.c).multiplyScalar(0.4 + 0.6 * d).toArray(puff.col, i * 3); puff.alpha[i] = s.k() * 0.5 * Math.min(1, a * 6) * (1 - a); } puff.flush();
    const ci = Math.min(total - 1, now), a = stops[Math.floor(ci)], b = stops[Math.min(total - 1, Math.floor(ci) + 1)], u = ci % 1; home.position.set(a.x + (b.x - a.x) * u, 0, a.z + (b.z - a.z) * u - 1.25); home.position.y = H(home.position.x, home.position.z) + Math.abs(Math.sin((goal - now) * Math.PI)) * Math.min(0.35, Math.abs(goal - now)); anchors.cur.copy(home.position).y += 1.75;
    const f = t * 0.16; eagle.position.set(Math.cos(f) * 13, 9.5 + Math.sin(t * 0.4) * 0.6, 3 + Math.sin(f) * 6); eagle.rotation.set(0, -f, 0.25); wl.rotation.z = -Math.sin(t * 3) * 0.22 * sm(0.2, 0.8, Math.sin(t * 0.7)); wr.rotation.z = -wl.rotation.z;
  } };
  const shots: Record<string, Shot> = { home: { w: 'el', p: [-1.8, 16.5, 48.5], at: [-1.8, 3.9, -5] } };
  places.forEach((p, i) => { const [sx, z] = SPOTS[i], y = H(sx, z); let mx = 0; for (let k = p.from; k <= p.to; k++) mx += stops[k].x / (p.to - p.from + 1); const x = sx * 0.55 + mx * 0.45; shots['p' + i] = { w: 'el', p: [x * 0.93, y * 0.6 + 6.6, z + (i > RIGHT ? 17.5 : 16)], at: [x, 1.3 + y * 0.5, z + 1.2] }; });
  places.forEach((_, i) => { const [x, z] = SPOTS[i]; shots['h' + i] = { w: 'el', p: [x, 14 + H(x, z) * 0.8, z + 19], at: [x, 6.6 + H(x, z) * 0.8, z - 1] }; }); // телефон: ел тұтас сыймайды, камера сол жылғы мекенмен бірге жүреді
  { const [x, z] = SPOTS[RIGHT]; shots['p' + RIGHT] = hill(RIGHT) ? { w: 'el', p: [x, 10.4, z + 24.8], at: [x + 1.4, 3.4, z + 1.2] } : { w: 'el', p: [x + 1, 11, z + 19.5], at: [x + 1.6, 2.2, z + 0.4] }; } // жолдың иіні мен төбе кадрға сыйсын
  stops.forEach((s, i) => { shots['s' + i] = { w: 'el', p: [s.x + 1.2, 3.9, s.z + 8.6] as V3, at: [s.x, 1.3, s.z - 1.4], shift: -0.15 }; });
  return { worlds: { el: world }, shots, api: { set: (n) => { goal = n; }, stop: (i) => stops[i] } };
}
