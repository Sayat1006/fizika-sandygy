/* Қай сабақта қандай ойын бар (сахнасы мұнда жүктелмейді) */
export const NAMES: Record<string, [string, string]> = { dop: ['Дәл тигіз', 'Точно в цель'], jol: ['Дәл тоқта', 'Точная остановка'], keme: ['Жүк кемесі', 'Грузовая баржа'], aina: ['Лазер мен айна', 'Лазер и зеркало'], tejeu: ['Тежегіш', 'Тормозной путь'], arba: ['Тіркес', 'Сцепка'] };
const G: Record<string, string> = {
  '10-zhmb-3:7': 'dop', '10-zhmb-3:8': 'dop', '10-zhmb-2:5': 'dop', '7:11': 'jol', '7:12': 'jol', '7:44': 'keme', '7:45': 'keme', '7:47': 'keme', '8:55': 'aina', '9:4': 'tejeu', '9:5': 'tejeu', '9:33': 'arba', '9:35': 'arba',
};
export const gameOf = (v: string, n: number): string | null => G[`${v}:${n}`] || null;
