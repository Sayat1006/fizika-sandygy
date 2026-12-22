import * as THREE from 'three';

export const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const COLD = new THREE.Color('#2f7dff'), MID = new THREE.Color('#ffb45e'), HOT = new THREE.Color('#ff4a1c');
/** Температураның түсі: көк → сары → қызыл */
export const heatColor = (t: number, out: THREE.Color) => (t < 0.5 ? out.lerpColors(COLD, MID, Math.max(0, t) * 2) : out.lerpColors(MID, HOT, Math.min(1, t) * 2 - 1));

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
export const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
export const wood = (base: string, dark: string, rx = 1, ry = 1) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512); g.strokeStyle = dark;
  for (let i = 0; i < 150; i++) { const y = rnd() * 512; g.globalAlpha = 0.05 + rnd() * 0.2; g.lineWidth = 0.6 + rnd() * 2.6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + rnd() * 18 - 9, 340, y + rnd() * 18 - 9, 512, y); g.stroke(); }
}, rx, ry);

export const std = (color: string, rough = 0.6, metal = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; return m;
}
export const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const lathe = (pts: [number, number][], seg = 64, from = 0, len = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, from, len);

/** Шыны: шетінде жарқырап, ортасында мөлдір */
export const glass = (color = '#bfe0ff', k = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
  vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: `uniform vec3 c;uniform float k;varying vec3 n,v;void main(){vec3 N=normalize(n),V=normalize(v);float f=1.-abs(dot(N,V));
   vec3 R=reflect(-V,N);float s=pow(max(dot(R,normalize(vec3(.5,.7,.5))),0.),50.)+.35*smoothstep(.93,.96,dot(R,normalize(vec3(-.75,.35,.55))));
   gl_FragColor=vec4(c*(.35+f)+s,(.05+.55*pow(f,2.4)+s*.7)*k);}`,
});

/** Жұмсақ нүктелер: бу, ағын, бояу. Түсі мен көлемі әр нүктеде бөлек */
export class Dots {
  pos: Float32Array; col: Float32Array; size: Float32Array; alpha: Float32Array; obj: THREE.Points; mat: THREE.ShaderMaterial;
  constructor(public n: number, additive = true, soft = 1) {
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3).fill(1); this.size = new Float32Array(n).fill(0.05); this.alpha = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('sz', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('al', new THREE.BufferAttribute(this.alpha, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { h: { value: 1000 }, k: { value: 1 }, soft: { value: soft } },
      vertexShader: 'attribute vec3 col;attribute float sz,al;uniform float h;varying vec3 c;varying float a;void main(){c=col;a=al;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*h*projectionMatrix[1][1]*.5/-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform float k,soft;varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float f=mix(smoothstep(1.,.75,d),pow(max(0.,1.-d),1.6),soft);gl_FragColor=vec4(c,a*k*f);}',
    });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false;
  }
  flush() { for (const k of ['position', 'col', 'sz', 'al']) (this.obj.geometry.attributes[k] as THREE.BufferAttribute).needsUpdate = true; }
}

/** Қысқа іздер: ағынның бағытын көрсететін сызықшалар (ені бар, 4K тақтада да көрінеді) */
export class Streaks {
  m: THREE.InstancedMesh; private o = new THREE.Object3D(); private c = new THREE.Color(); private a = new THREE.Vector3(1, 0, 0); private d = new THREE.Vector3();
  mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  constructor(n: number, public w: number) { this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), this.mat, n); this.m.frustumCulled = false; this.m.setColorAt(0, this.c); }
  set(i: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, t: number, len: number) {
    this.d.set(vx, vy, vz); const s = this.d.length() || 1e-6; this.d.divideScalar(s);
    this.o.position.set(x, y, z); this.o.quaternion.setFromUnitVectors(this.a, this.d); this.o.scale.set(this.w * (1 + len * s), this.w, this.w); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, heatColor(t, this.c));
  }
  flush() { this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}

/** Сәуле: a нүктесінен b нүктесіне жүгіретін толқын-таспа */
export function wave(a: THREE.Vector3, b: THREE.Vector3, color: string, width = 0.035, amp = 0.16, len = 0.9) {
  const L = a.distanceTo(b);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, k: { value: 1 }, p: { value: 1 }, c: { value: new THREE.Color(color) }, L: { value: L }, w: { value: width }, A: { value: amp }, W: { value: len } },
    vertexShader: `uniform float t,L,w,A,W;varying float u,e;void main(){u=uv.x;e=uv.y*2.-1.;float q=6.28318/W,s=u*L*q-t*5.;float env=smoothstep(0.,.06,u)*smoothstep(1.,.97,u);
      float y=A*env*sin(s),d=A*env*q*cos(s);vec2 n=normalize(vec2(-d,1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(u*L+n.x*e*w,y+n.y*e*w,0.,1.);}`,
    fragmentShader: `uniform float k,p,t,L;uniform vec3 c;varying float u,e;void main(){float g=.45+.55*pow(.5+.5*sin(u*L*1.3-t*3.2),2.);gl_FragColor=vec4(c*1.6,k*g*smoothstep(1.,.3,abs(e))*smoothstep(0.,.05,u)*step(u,p));}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 260, 1), mat); m.frustumCulled = false; m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize());
  return { m, u: mat.uniforms };
}
