import type { Out } from './types';

/** Миссияның барысы. Бет ашық тұрғанда сақталады: слайдқа ауысып, қайта келуге болады. Тақта қайта ашылғанда тазарады. */
export interface Mem { alarm: number; labs: number[][]; law: boolean; st: { v: number | null; o: Out }[]; end: number }
export const MEM = new Map<string, Mem>();
