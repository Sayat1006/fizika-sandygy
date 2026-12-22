/* Реактивті қозғалыс: импульстің сақталуы (бастапқы импульс нөл) */
/** Дененің m бөлігі u жылдамдықпен бөлінсе, қалған M бөлігі алатын жылдамдық */
export const recoil = (m: number, u: number, M: number) => (m * u) / M;
/** Есеп: 2 кг модель, 0,1 кг газ, 200 м/с */
export const MODEL = { all: 2, gas: 0.1, u: 200 };
export const modelV = () => recoil(MODEL.gas, MODEL.u, MODEL.all - MODEL.gas);
/** Циолковский: газ үзіліссіз шыққанда */
export const tsiolkovsky = (u: number, m0: number, m1: number) => u * Math.log(m0 / m1);
/** Астронавт: скафандрымен 120 кг */
export const ASTRO = 120;
