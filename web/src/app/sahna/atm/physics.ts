/* Атмосфералық қысым */
export const P0 = 101325, G = 9.8, HG = 13600, WATER = 1000;
/** Стандартты атмосфера (тропосфера, 11 км-ге дейін): h метрмен → Па */
export const pressure = (h: number) => P0 * (1 - 2.25577e-5 * h) ** 5.2559;
export const mmHg = (p: number) => p / 133.322;
/** Осы қысым ұстап тұратын сұйық бағанының биіктігі, м */
export const column = (p: number, rho: number) => p / (rho * G);
/** 1 м² үстіндегі ауаның массасы, т */
export const airTons = () => P0 / G / 1000;
/** Магдебург шарлары: ішінде ауаның k үлесі қалды; радиусы R */
export const pull = (R: number, k: number) => Math.PI * R * R * P0 * (1 - k);
