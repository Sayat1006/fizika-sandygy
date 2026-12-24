/* «Үйде ойна»: әр ойынның ең жақсы ұпайы осы құрылғыда ғана сақталады */
const K = (id: string) => `sb-oiyn-best-${id}`;
export const bestOf = (id: string): number | null => { try { const x = localStorage.getItem(K(id)); return x === null ? null : Number(x) || 0; } catch { return null; } };
export const saveBest = (id: string, x: number) => { try { if (x > (bestOf(id) ?? -1)) localStorage.setItem(K(id), String(x)); } catch { /* */ } };
