import * as THREE from 'three';
import { box, mesh, std } from './gfx';

/** Қарапайым адам: аяқ-қолы бұрышпен қозғалады */
export function person(shirt: string, pants: string, hat?: string) {
  const g = new THREE.Group(), sk = std('#c98d62', 0.6), s = std(shirt, 0.75), p = std(pants, 0.8), b = std('#1c1f27', 0.6); g.add(mesh(new THREE.CapsuleGeometry(0.2, 0.42, 8, 20), s, 0, 1.18, 0), mesh(new THREE.SphereGeometry(0.17, 24, 18), sk, 0, 1.76, 0)); g.add(mesh(new THREE.SphereGeometry(0.185, 24, 14, 0, 7, 0, 1.4), std(hat || '#2a1c14', 0.8), 0, 1.79, 0)); const lim = (x: number, y: number, r: number, l: number, m: THREE.Material, end: THREE.Material, foot: boolean) => { const q = new THREE.Group(); q.position.set(0, y, x); q.add(mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m, 0, -l / 2, 0), foot ? box(0.27, 0.1, 0.14, end, 0.05, -l - 0.1, 0) : mesh(new THREE.SphereGeometry(r * 1.05, 14, 10), end, 0, -l - 0.07, 0)); g.add(q); return q; };
  return { g, l: [lim(-0.11, 0.86, 0.095, 0.66, p, b, true), lim(0.11, 0.86, 0.095, 0.66, p, b, true)], a: [lim(-0.27, 1.42, 0.07, 0.5, s, sk, false), lim(0.27, 1.42, 0.07, 0.5, s, sk, false)] };
}
