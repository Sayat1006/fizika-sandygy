import type { Stage } from '../sahna/engine';

/* Миссия-сабақтың сипаттамасы. Барысы (Flow.tsx) бәріне ортақ: дабыл → тәжірибе → заң → топқа есеп → жауапты іске қосу → қорытынды.
   Мәтіндер жұп түрінде: [қазақша, орысша]. */
export type S2 = [string, string];
export type Out = 'off' | 'lo' | 'ok' | 'hi' | 'boom';
/** Аспап көрсеткіші: атауы мен мәні; соңғысы — нәтиже (қызғылт сары) */
export type Meter = [S2, string | S2];
export interface Lab {
  tab: S2; h: S2; p: S2; /** кестенің екі жолы */ x: string | S2; y: string | S2; xs: number[];
  /** x → кестедегі нәтиже */ f: (x: number) => string | S2; end: S2;
}
export interface Task {
  name: S2; level: 'A' | 'B' | 'C'; text: S2; sym: string; unit: string | S2; /** дұрыс жауабы */ ans: number;
  /** жауаптың көріністегі салдары: 1 — дәл, одан аз/көп — ауытқуы */ k: (v: number) => number;
  /** топ жауабынан кейінгі аспаптар */ m: (v: number) => Meter[];
}
export interface Mission {
  alarm: { h: S2; p: S2; q: S2; opts: S2[]; ok: number; m: Meter[]; why: S2; pin?: S2 };
  labs: Lab[]; labPin?: S2;
  law: { h: S2; p: S2; f: string; more?: string[]; note: S2 };
  cards: S2; tasks: Task[];
  /** «Жарық беру» сияқты қадамның аты, тақырыбы, батырмасы */ act: { tab: S2; h: S2; fire: S2; retry: S2 };
  /** ауытқудан күйге; әдепкісі: 3% дәлдік */ out?: (k: number) => Out;
  /** күйдің қысқа аты мен түсіндірмесі */ say: (o: Out, i: number) => [S2, S2];
  /** қатесін талдауға арналған сұрақ */ hint: (i: number) => S2;
  end: { tab: S2; done: S2; left: (n: number) => S2; q: S2; a: S2 };
  home: [S2, S2, S2];
  make: () => Stage<World4>;
}
/** Көрініс: алаңда тәжірибе (lab), төрт орында төрт топтың жауабы (feed) */
export interface World4 { lab: (n: number, x: number | null) => void; feed: (i: number, k: number | null, o: Out) => void }
export const outOf = (k: number): Out => (!(k >= 0) ? 'lo' : k < 0.97 ? 'lo' : k <= 1.03 ? 'ok' : 'hi');
/** Сан: үтірмен, артық нөлсіз, мыңдықтары бөлінген */
export const n2 = (x: number, big = 1e9): string | S2 => {
  if (!Number.isFinite(x) || Math.abs(x) > big) return ['өте көп', 'очень много'];
  const a = Math.abs(x), d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 0.1 || a === 0 ? 2 : 4;
  let [w, r = ''] = x.toFixed(d).split('.'); r = r.replace(/0+$/, ''); if (w.replace('-', '').length > 4) w = w.replace(/\B(?=(\d{3})+$)/g, '\u00a0'); return r ? `${w},${r}` : w;
};
/** Мән мен бірлігі */
export const q2 = (x: number, u: string | S2, big?: number): S2 => { const s = n2(x, big), one = (k: 0 | 1) => (typeof s === 'string' ? `${s}\u00a0${typeof u === 'string' ? u : u[k]}` : s[k]); return [one(0), one(1)]; };
