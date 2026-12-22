/* Электромагниттік индукция. Магнит осі бойындағы ағын: x — магниттің шарғы ортасынан қашықтығы */
export const flux = (x: number, a = 1.5) => 1 / (1 + (x / a) ** 2) ** 1.5;
/** ЭҚК = −ΔΦ/Δt */
export const emf = (x0: number, x1: number, dt: number) => (dt > 0 ? -(flux(x1) - flux(x0)) / dt : 0);
/** Рамка: Φ = BS·cos(ωt) → ε = BSω·sin(ωt); f — айналым/с, салыстырмалы бірлік */
export const frameEmf = (f: number, ph: number) => f * Math.sin(ph);
/** Жел турбинасының қуаты жел жылдамдығының кубына пропорционал; 12 м/с-та толық қуат */
export const wind = (v: number) => (v < 3 ? 0 : Math.min(1, (v / 12) ** 3));
