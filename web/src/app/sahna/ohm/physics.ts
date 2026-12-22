/* Ом заңы сахнасының есебі: кернеу В, кедергі Ом, ток А */
export const amps = (U: number, R: number) => U / R;
export type Res = '4' | '8' | '16' | '20';
/** 12 В-тік шам: қызған қылының кедергісі (шамамен, 24 Вт) */
export const LAMP_R = 6, LAMP_U = 12, MAINS = 220;
/** Шиыршықтың қызуы 0…1: қуаттан (I²R), 30 Вт — айқын қызарады */
export const glow = (U: number, R: number) => Math.min(1, (amps(U, R) ** 2 * R) / 30);
export const turns = (R: number) => Math.round(R * 1.5);
