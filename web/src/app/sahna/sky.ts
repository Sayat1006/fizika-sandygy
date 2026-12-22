import * as THREE from 'three';
import { Dots, NOISE, rnd } from './gfx';

/* Аспан денелері: жұлдыздар, Күн, Жер, Ай. Көлеңке шейдерде геометриядан есептеледі: беттің әр нүктесінен Күн дискісінің қанша бөлігі жабылғаны. */
export const COVER = /* glsl */`
float cover(vec3 p,vec3 S,float Rs,vec3 B,float Rb){vec3 s=S-p,b=B-p;float ds=length(s),db=length(b);if(dot(s,b)<=0.||db>ds)return 0.;
 float A=asin(min(1.,Rs/ds)),C=asin(min(1.,Rb/db)),q=acos(clamp(dot(s,b)/(ds*db),-1.,1.));
 return clamp((A+C-q)/(2.*min(A,C)),0.,1.)*min(1.,(C*C)/(A*A));}`;
export function stars(n = 1500, r = 110) {
  const s = new Dots(n, true, 0.8); for (let i = 0; i < n; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(r); v.toArray(s.pos, i * 3); s.size[i] = (0.2 + rnd() ** 6 * 0.9) * (r / 110); s.alpha[i] = 0.35 + rnd() * 0.65; const w = rnd(); s.col.set([0.8 + w * 0.2, 0.88, 1.1 - w * 0.3], i * 3); } s.flush(); return s;
}
export function sunBall(R: number) {
  const u = { t: { value: 0 } }, g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p,n,v;void main(){p=normalize(position)*3.3;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: `${NOISE} uniform float t;varying vec3 p,n,v;void main(){vec3 q=p*.95;float a=fbm(q*1.6+vec3(0.,t*.07,t*.05)+fbm(q*2.+t*.06)*1.6),b=fbm(q*4.5-t*.1);float m=dot(normalize(n),normalize(v));vec3 c=mix(vec3(.95,.18,.02),vec3(1.35,.42,.04),smoothstep(.32,.62,a));c=mix(c,vec3(1.9,1.05,.22),smoothstep(.56,.8,a*.7+b*.4));gl_FragColor=vec4(c*(.72+.5*m)+vec3(.9,.25,.03)*pow(1.-m,2.2),1.);}` })));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(R * 6.5, R * 6.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float r=length(v)*3.25;gl_FragColor=vec4(vec3(1.,.36,.06)*smoothstep(3.25,1.,r)*exp(-(r-1.)*1.9)*.8,1.);}' })); g.add(halo);
  return { g, update(t: number, cam: THREE.Camera) { u.t.value = t; halo.quaternion.copy(cam.quaternion); } };
}
export interface Shade { S: THREE.Vector3; Rs: number; B: THREE.Vector3; Rb: number }
const shU = (s: Shade) => ({ S: { value: s.S }, Rs: { value: s.Rs }, B: { value: s.B }, Rb: { value: s.Rb } });
const VS = 'varying vec3 p,w,v,P;void main(){p=position;w=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);P=q.xyz;v=cameraPosition-q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
/** cap — полюстегі мұздың ақтығы: камера жоғарыдан қараса, азайту керек */
export function earthBall(R: number, s: Shade, cap = 1) {
  const u = { t: { value: 0 }, cap: { value: cap }, ...shU(s) };
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `${NOISE}${COVER} uniform float t,cap,Rs,Rb;uniform vec3 S,B;varying vec3 p,w,v,P;void main(){vec3 q=normalize(p),s=normalize(S-P);float h=fbm(q*1.9+4.2)+.25*fbm(q*7.);float land=smoothstep(.605,.63,h);float lat=abs(q.y);
   vec3 c=mix(mix(vec3(.01,.06,.2),vec3(.02,.2,.42),smoothstep(.45,.61,h)),mix(vec3(.12,.3,.1),vec3(.45,.36,.2),smoothstep(.64,.76,h+(.3-lat)*.12)),land);c=mix(c,vec3(.9)*mix(.6,1.,cap),smoothstep(.8,.9,lat+h*.12+(cap-1.)*.08));
   float cl=smoothstep(.5,.74,fbm(q*vec3(2.6,4.4,2.6)+vec3(t*.012,9.,0.)));c=mix(c,vec3(.95)*mix(.72,1.,cap),cl*.7);float d=dot(normalize(w),s),l=smoothstep(-.12,.35,d);float f=pow(1.-max(0.,dot(normalize(w),normalize(v))),2.6);float k=1.-cover(P,S,Rs,B,Rb)*step(0.,d);
   vec3 city=vec3(1.,.62,.25)*land*(1.-cl)*smoothstep(.7,.85,n3(q*52.))*(1.-l)*.9;gl_FragColor=vec4(c*(l*k*1.35+.02)+city+vec3(.25,.55,1.)*f*(l*k*.9+.1),1.);}` })); m.rotation.z = 0.41;
  return { m, u };
}
export function moonBall(R: number, s: Shade) {
  const u = { r: { value: 0 }, ...shU(s) };
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: `${NOISE}${COVER} uniform float Rs,Rb;uniform vec3 S,B;varying vec3 p,w,v,P;void main(){vec3 q=normalize(p),s=normalize(S-P);float a=fbm(q*2.2+3.),b=fbm(q*9.);vec3 c=mix(vec3(.3,.3,.33),vec3(.78,.77,.75),smoothstep(.38,.62,a))*(.7+.55*b);
   float d=max(0.,dot(normalize(w+(b-.5)*.25),s)),k=cover(P,S,Rs,B,Rb);vec3 lit=mix(vec3(1.25),vec3(.5,.11,.035),smoothstep(.55,.95,k))*mix(1.,.55,k);gl_FragColor=vec4(c*(d*lit+.035),1.);}` }));
  return { m, u };
}
