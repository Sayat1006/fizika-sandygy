/* Еркін және еріксіз тербелістер, резонанс */
export const G = 9.8;
/** Математикалық маятниктің периоды, с (l — метрмен) */
export const period = (l: number) => 2 * Math.PI * Math.sqrt(l / G);
/** Еріксіз тербеліс амплитудасы (статикалық ығысуға қатысты). r = f/f₀, z — өшу коэффициенті */
export const gain = (r: number, z: number) => 1 / Math.hypot(1 - r * r, 2 * z * r);
/** Тербелмелі жүйенің бір қадамы: a — күш (масса бірлігіне), w — меншікті бұрыштық жиілік */
export function osc(s: { x: number; v: number }, a: number, w: number, z: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (a - 2 * z * w * s.v - w * w * s.x) * h; s.x += s.v * h; } }
