import * as THREE from 'three';
import { plateStep } from './physics';
import type { Fx, V3 } from '../engine';
import { Dots, NOISE, heatColor, mesh, rnd, wave } from '../gfx';

/* Ғарыш: Күн, Жер, арасындағы вакуум. Арақашықтық пен өлшемдер шартты (көрсету үшін жақындатылған). */
const SUN = new THREE.Vector3(-8.6, 0.9, -5), EARTH = new THREE.Vector3(4.4, -0.3, 0), ER = 1.75;
const PB = new THREE.Vector3(1.6, 1.75, 4), PW = new THREE.Vector3(1.6, -0.95, 4);

export function buildSpace() {
  const g = new THREE.Group();
  const stars = new Dots(1700, true, 0.8); for (let i = 0; i < stars.n; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(110); v.toArray(stars.pos, i * 3); stars.size[i] = 0.2 + rnd() ** 6 * 0.9; stars.alpha[i] = 0.35 + rnd() * 0.65; const w = rnd(); stars.col.set([0.8 + w * 0.2, 0.88, 1.1 - w * 0.3], i * 3); } stars.flush(); g.add(stars.obj);
  const u = { t: { value: 0 } };
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3.3, 96, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p,n,v;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `${NOISE} uniform float t;varying vec3 p,n,v;void main(){vec3 q=p*.95;float a=fbm(q*1.6+vec3(0.,t*.07,t*.05)+fbm(q*2.+t*.06)*1.6),b=fbm(q*4.5-t*.1);float m=dot(normalize(n),normalize(v));vec3 c=mix(vec3(.95,.18,.02),vec3(1.35,.42,.04),smoothstep(.32,.62,a));c=mix(c,vec3(1.9,1.05,.22),smoothstep(.56,.8,a*.7+b*.4));gl_FragColor=vec4(c*(.72+.5*m)+vec3(.9,.25,.03)*pow(1.-m,2.2),1.);}` })); sun.position.copy(SUN); g.add(sun);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 21.5), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${NOISE} uniform float t;varying vec2 v;void main(){float r=length(v)*3.25,a=atan(v.y,v.x);float k=smoothstep(3.25,1.,r)*exp(-(r-1.)*1.9);k*=.75+.5*n3(vec3(cos(a)*3.,sin(a)*3.,t*.25+r));gl_FragColor=vec4(vec3(1.,.36,.06)*k*.8,1.);}` })); halo.position.copy(SUN); g.add(halo);
  const toSun = SUN.clone().sub(EARTH).normalize();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(ER, 96, 64), new THREE.ShaderMaterial({ uniforms: { ...u, s: { value: toSun } }, vertexShader: 'varying vec3 p,w,v;void main(){p=position;w=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);v=cameraPosition-q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `${NOISE} uniform float t;uniform vec3 s;varying vec3 p,w,v;void main(){vec3 q=normalize(p);float h=fbm(q*1.9+4.2)+.25*fbm(q*7.);float land=smoothstep(.605,.63,h);float lat=abs(q.y);
     vec3 c=mix(mix(vec3(.01,.06,.2),vec3(.02,.2,.42),smoothstep(.45,.61,h)),mix(vec3(.12,.3,.1),vec3(.45,.36,.2),smoothstep(.64,.76,h+(.3-lat)*.12)),land);c=mix(c,vec3(.9),smoothstep(.8,.9,lat+h*.12));
     float cl=smoothstep(.5,.74,fbm(q*vec3(2.6,4.4,2.6)+vec3(t*.012,9.,0.)));c=mix(c,vec3(.95),cl*.85);float d=dot(normalize(w),s),l=smoothstep(-.12,.35,d);float f=pow(1.-max(0.,dot(normalize(w),normalize(v))),2.6);
     vec3 city=vec3(1.,.62,.25)*land*(1.-cl)*smoothstep(.7,.85,n3(q*52.))*(1.-l)*.9;gl_FragColor=vec4(c*(l*1.35+.015)+city+vec3(.25,.55,1.)*f*(l*.95+.1),1.);}` })); earth.position.copy(EARTH); earth.rotation.z = 0.41; g.add(earth);
  const light = new THREE.DirectionalLight('#fff0d8', 3); light.position.copy(SUN); light.target.position.copy(PB).lerp(PW, 0.5); g.add(light, light.target);
  // Күн → Жер
  const rays: ReturnType<typeof wave>[] = []; for (let i = 0; i < 6; i++) { const y = (i - 2.5) * 0.52; const b = EARTH.clone().add(new THREE.Vector3(-Math.sqrt(Math.max(0, ER * ER - y * y)) * 0.98, y, 0.25)); const a = SUN.clone().add(new THREE.Vector3(3, y * 1.4, 1)); const r = wave(a, b, i % 2 ? '#ffd27a' : '#ff9a4a', 0.024, 0.13, 0.85); rays.push(r); g.add(r.m); }
  // қара және ақ тақтайша
  const plates = new THREE.Group(); g.add(plates);
  const mk = (p: THREE.Vector3, c: string) => { const m = new THREE.MeshLambertMaterial({ color: c, emissive: '#ff4a14', emissiveIntensity: 0 }); const b = mesh(new THREE.BoxGeometry(0.16, 2, 2), m, p.x, p.y, p.z); b.rotation.y = 0.62; plates.add(b); return m; };
  const mb = mk(PB, '#0c0d10'), mw = mk(PW, '#ffffff'); mw.emissive.set('#fff4e4'); mw.emissiveIntensity = 0.32; const pr: { r: ReturnType<typeof wave>; back: boolean }[] = [];
  for (const P of [PB, PW]) for (let i = 0; i < 3; i++) { const e = P.clone().add(new THREE.Vector3(-0.4, (i - 1) * 0.54, 0.05)), a = new THREE.Vector3(-6, e.y * 0.75 + 0.3, 1.4); const r = wave(a, e, '#ffc05a', 0.028, 0.13, 0.85); plates.add(r.m); pr.push({ r, back: false }); if (P === PW) { const q = wave(e, new THREE.Vector3(-3.4, e.y - 1.9 - i * 0.15, 4.4), '#ffe2ae', 0.022, 0.11, 0.8); plates.add(q.m); pr.push({ r: q, back: true }); } }
  let tb = 0, tw = 0, on = false, el = 0; const c = new THREE.Color();
  return {
    group: g, dots: [stars], bg: '#02030a', ambient: ['#5870a8', 0.35] as [string, number], door: [[2, 6, 34], [-2, 0, 0]] as [V3, V3],
    anchors: { sun: SUN.clone().add(new THREE.Vector3(0, -0.2, 3.3)), vacuum: new THREE.Vector3(-0.9, 1.7, 0), earth: EARTH.clone().add(new THREE.Vector3(0.2, ER + 0.1, 0)), black: PB.clone().add(new THREE.Vector3(1.05, 0, 0.4)), white: PW.clone().add(new THREE.Vector3(1.05, 0, 0.4)) } as Record<string, THREE.Vector3>,
    heatPlates(v: boolean) { on = v; el = 0; if (!v) tb = tw = 0; }, temps: () => [tb, tw] as const,
    update(t: number, dt: number, f: Fx, cam: THREE.Camera) {
      u.t.value = t; halo.quaternion.copy(cam.quaternion); earth.rotation.y = t * 0.035; earth.scale.setScalar(Math.max(0.001, 1 - f.plates));
      rays.forEach((r, i) => { r.u.t.value = t + i * 0.7; r.u.k.value = f.rays; r.m.visible = f.rays > 0.01; });
      plates.visible = f.plates > 0.01; if (on) { el += dt; tb = plateStep(tb, 0.92, dt); tw = plateStep(tw, 0.2, dt); }
      pr.forEach(({ r, back }, i) => { r.u.t.value = t + i * 0.4; r.u.k.value = on ? f.plates : 0; r.u.p.value = Math.min(1, Math.max(0, el * 1.1 - (back ? 1 : 0))); });
      mb.emissiveIntensity = tb * 0.2;  mb.emissive.copy(heatColor(0.5 + tb * 0.5, c));
      plates.position.x = (1 - f.plates) * 9;
    },
  };
}
