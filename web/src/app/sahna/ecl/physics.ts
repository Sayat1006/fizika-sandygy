/* Тұтылу сахнасының геометриясы. Өлшемдер шартты, ал көлеңке осы өлшемдерден дәл есептеледі. */
export const SUN_X = -30, SUN_R = 2.2, EARTH_R = 1.5, MOON_R = 0.42, ORBIT = 6.2;
/** Толық көлеңке конусының ұзындығы: денеден ұшына дейін */
export const umbra = (R: number, dist: number) => (R * dist) / (SUN_R - R);
/** Ортадағы шамның қабырғадағы көлеңкесі: l — шамнан допқа дейін, L — қабырғаға дейін. [толық, жартылай көлеңкенің радиусы] */
export const wallShadow = (src: number, ball: number, l: number, L: number): [number, number] => [Math.max(0, ball + ((ball - src) * (L - l)) / l), ball + ((ball + src) * (L - l)) / l];
/** Ай орбитасының көлбеуі (шындықта 5,1°; көрінуі үшін сахнада үлкен) */
export const TILT_REAL = 5.1, TILT = (17 * Math.PI) / 180;
/** Ұқсас үшбұрыштар: ағаштың биіктігі */
export const treeH = (man: number, manSh: number, sh: number) => (sh * man) / manSh;
/** Бір жарым дискінің жабылған үлесі: d — орталықтардың арасы (Күн радиусымен), k — Ай/Күн көрінерлік радиусы */
export const covered = (d: number, k = 1.03) => { d = Math.abs(d); if (d >= 1 + k) return 0; if (d <= k - 1) return 1; const a = Math.acos(Math.min(1, Math.max(-1, (d * d + 1 - k * k) / (2 * d)))), b = Math.acos(Math.min(1, Math.max(-1, (d * d + k * k - 1) / (2 * d * k)))); return (a - Math.sin(2 * a) / 2 + k * k * (b - Math.sin(2 * b) / 2)) / Math.PI; };
