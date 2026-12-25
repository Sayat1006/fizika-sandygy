/* Ойындар: «Сабаққа қосу» таңдауы және қолданылу есебі (тек мұғалімнің өз аккаунты, оқушы туралы дерек жазылмайды) */
import { useEffect, useState } from 'react';
import { sb } from './data';

export type GameKind = 'offer' | 'demo' | 'home' | 'start' | 'finish';
export type GameSrc = '' | 'file' | 'offer' | 'cabinet' | 'board';
const SRCS: readonly string[] = ['file', 'offer', 'cabinet', 'board'];
/** Мекенжайдағы ?from= мәні */
export const srcOf = (x: string | null): GameSrc => (x && SRCS.includes(x) ? (x as GameSrc) : '');
/** Ойынның мекенжайы: how — қалай ашылады */
export const gameUrl = (id: string, v: string, n: number, from: GameSrc, how?: 'demo' | 'home') => `/oiyn/${id}?${how ? how + '&' : ''}v=${encodeURIComponent(v)}&n=${n}${from ? `&from=${from}` : ''}`;

/** Әкімші есебіне: күніне бір ойыннан әр түрі бір-ақ рет жазылады. Кірмеген адам есептелмейді, қате болса ойынға әсер етпейді */
export function logGame(uid: string | undefined, kind: GameKind, game: string, at: { v?: string | null; n?: number; src?: GameSrc; phones?: number } = {}) {
  if (!uid || !navigator.onLine) return;
  const v = (at.v || '').slice(0, 12), n = at.n && at.n > 0 && at.n <= 200 ? Math.floor(at.n) : 0;
  void sb.from('game_log').insert({ game, kind, v, n, src: at.src || '', phones: Math.min(200, at.phones || 0) }).then(() => {}, () => {});
}

const keyOf = (uid: string) => `fs-gp-${uid}`;
const local = (uid: string): string[] => { try { const x = JSON.parse(localStorage.getItem(keyOf(uid)) || '[]'); return Array.isArray(x) ? x.filter((k) => typeof k === 'string') : []; } catch { return []; } };
const keep = (uid: string, x: string[]) => { try { localStorage.setItem(keyOf(uid), JSON.stringify(x)); } catch { /* */ } };
/** Сабағына ойын қосқандар: «нұсқа|нөмір». Интернет жоқ болса, осы құрылғыдағы соңғы күйі */
export async function loadPicks(uid: string): Promise<string[]> {
  if (!navigator.onLine) return local(uid);
  try { const { data, error } = await sb.from('game_picks').select('v,n'); if (error || !data) return local(uid); const x = data.map((r) => `${r.v}|${r.n}`); keep(uid, x); return x; } catch { return local(uid); }
}
let mem: { uid: string; set: ReadonlySet<string> } | null = null, wait: string | null = null;
const subs = new Set<() => void>();
const put = (uid: string, set: ReadonlySet<string>) => { mem = { uid, set }; keep(uid, [...set]); subs.forEach((f) => f()); };
/** Кабинетке: таңдаулар және оны ауыстыру. Сақталмаса, қайтарылып, false береді */
export function usePicks(uid: string | undefined) {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((x) => x + 1); subs.add(f);
    if (uid && mem?.uid !== uid && wait !== uid) { wait = uid; void loadPicks(uid).then((x) => { wait = null; put(uid, new Set(x)); }); }
    return () => { subs.delete(f); };
  }, [uid]);
  const set: ReadonlySet<string> = mem && mem.uid === uid ? mem.set : new Set();
  const toggle = async (v: string, n: number): Promise<boolean> => {
    if (!uid) return false;
    const k = `${v}|${n}`, on = set.has(k), was = set, next = new Set(set); if (on) next.delete(k); else next.add(k); put(uid, next);
    const { error } = on ? await sb.from('game_picks').delete().eq('v', v).eq('n', n) : await sb.from('game_picks').insert({ v, n });
    if (error && error.code !== '23505') { put(uid, was); return false; }
    return true;
  };
  return { has: (v: string, n: number) => set.has(`${v}|${n}`), toggle };
}
