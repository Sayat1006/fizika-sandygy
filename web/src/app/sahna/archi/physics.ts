/* Архимед күші сахнасының есебі. SI бірліктері; g = 10 м/с² (презентациядағыдай). Дене — тік призма, H биіктік. */
export const G = 10;
export type Liquid = 'kero' | 'water' | 'dead';
export type Solid = 'stone' | 'iron' | 'alu';
export const RHO_L: Record<Liquid, number> = { kero: 800, water: 1000, dead: 1240 };
export const RHO_S: Record<Solid, number> = { stone: 2500, iron: 7800, alu: 2700 };
/** Призманың өлшемі: табаны 0,1 × 0,1 м, биіктігі 0,2 м → V = 2 дм³ */
export const S0 = 0.01, H0 = 0.2, V0 = S0 * H0;

/** top — дененің үстіңгі бетінің тереңдігі, м (теріс — судан жоғары). Масштаб k: ұзындықтың үлесі */
export function forces(solid: Solid, liquid: Liquid, top: number, k = 1) {
  const H = H0 * k, S = S0 * k * k, wet = Math.max(0, Math.min(H, top + H)), rho = RHO_L[liquid];
  const mg = RHO_S[solid] * S * H * G, V = S * wet, Fa = rho * G * V;
  const pTop = Math.max(0, rho * G * top), pBot = Math.max(0, rho * G * (top + H));
  return { mg, V, Fa, P: mg - Fa, pTop, pBot, Ftop: pTop * S, Fbot: pBot * S, share: wet / H };
}
