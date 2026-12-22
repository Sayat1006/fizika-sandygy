import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { sb } from './data';
import type { Student } from './lesson';

/* Мұғалімнің телефоны — пульт. Тақтадағы QR-ды телефонмен бір рет оқиды, кіру керек емес.
   QR-да тек ашық кілт тұрады: екі құрылғы ортақ құпия арна атауын ECDH арқылы өздері есептейді, сондықтан
   QR-ды тақтадан суретке түсіріп алған оқушы жазбалар мен дұрыс жауаптарды көре алмайды.
   Бірінші қосылған телефон ғана қабылданады, содан кейін QR жарамсыз. */

export type Cmd =
  | { c: 'hi' } | { c: 'go'; d: 1 | -1 } | { c: 'to'; i: number } | { c: 'dark' } | { c: 'timer'; s: number }
  | { c: 'ask' } | { c: 'show' } | { c: 'close' } | { c: 'cards'; q: string; a: [number, string][] };
export interface RemoteState {
  topic: string; grade: number; i: number; n: number; step: number; max: number; title: string; next: string; notes: string; answer: string;
  canAsk: boolean; dark: boolean; run: boolean;
  stage: { name: string; k: number; of: number; left: number; late: number; notes: string[] } | null;
  show: { id: string; text: string; options: string[]; correct: string; reveal: boolean; at: number; of: number; got: number[]; answered: number; total: number } | null;
  students: Student[];
}

const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' } as const;
const newKeys = async () => { const k = await crypto.subtle.generateKey(EC, false, ['deriveBits']); return { priv: k.privateKey, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) }; };
/** Ортақ құпиядан арнаның атауы */
async function secretName(priv: CryptoKey, pub: string) {
  const other = await crypto.subtle.importKey('raw', unb64(pub), EC, false, []);
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: other }, priv, 256);
  return 'rc:' + b64(await crypto.subtle.digest('SHA-256', bits));
}
const pairName = async (pub: string) => 'rp:' + b64(await crypto.subtle.digest('SHA-256', unb64(pub))).slice(0, 24);
const open = (name: string) => sb.channel(name, { config: { broadcast: { self: false } } });
const keep = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string | null) => { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch { /* */ } } };

/* ───────── тақта ───────── */
export interface RemoteHost { on: boolean; url: string; pair: () => Promise<void>; off: () => void; cancel: () => void; send: (s: RemoteState) => void; handler: { current: (c: Cmd) => void } }
export function useRemoteHost(): RemoteHost {
  const [name, setNameS] = useState<string | null>(() => keep.get('fs-rc-host'));
  const setName = (n: string | null) => { keep.set('fs-rc-host', n); setNameS(n); };
  const [url, setUrl] = useState('');
  const handler = useRef<(c: Cmd) => void>(() => {});
  const ch = useRef<RealtimeChannel | null>(null), pch = useRef<RealtimeChannel | null>(null), last = useRef<RemoteState | null>(null);
  const push = () => { if (last.current) void ch.current?.send({ type: 'broadcast', event: 's', payload: last.current }); };
  useEffect(() => {
    if (!name) return;
    const c = open(name).on('broadcast', { event: 'c' }, ({ payload }) => { const p = payload as Cmd; if (p.c === 'hi') push(); else handler.current(p); }).subscribe((st) => { if (st === 'SUBSCRIBED') push(); });
    ch.current = c;
    return () => { ch.current = null; void sb.removeChannel(c); };
  }, [name]);
  const cancel = useCallback(() => { if (pch.current) void sb.removeChannel(pch.current); pch.current = null; setUrl(''); }, []);
  const pair = async () => {
    cancel();
    const me = await newKeys(); let taken = false;
    const c = open(await pairName(me.pub));
    pch.current = c;
    c.on('broadcast', { event: 'hello' }, async ({ payload }) => {
      const pub = String((payload as { pub?: string }).pub || '');
      if (taken) return; taken = true;
      try {
        const nm = await secretName(me.priv, pub);
        await c.send({ type: 'broadcast', event: 'ok', payload: { pub } });
        setName(nm); setTimeout(() => { if (pch.current === c) cancel(); }, 800);
      } catch { taken = false; }
    }).subscribe((st) => { if (st === 'SUBSCRIBED') setUrl(`${location.origin}/r#${me.pub}`); });
  };
  useEffect(() => cancel, [cancel]);
  const send = (s: RemoteState) => { last.current = s; push(); };
  return { on: !!name, url, pair, cancel, off: () => { void ch.current?.send({ type: 'broadcast', event: 'bye', payload: {} }); setTimeout(() => setName(null), 200); }, send, handler };
}

/* ───────── телефон ───────── */
export type PhoneStatus = 'pair' | 'on' | 'taken' | 'bye' | 'none';
export function useRemotePhone() {
  const [status, setStatus] = useState<PhoneStatus>('pair');
  const [st, setSt] = useState<RemoteState | null>(null);
  const [seen, setSeen] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const ch = useRef<RealtimeChannel | null>(null);
  useEffect(() => {
    const pub = location.hash.slice(1), saved = keep.get('fs-rc-phone');
    if (!pub) { if (saved) setName(saved); else setStatus('none'); return; }
    if (saved && keep.get('fs-rc-pub') === pub) { setName(saved); return; } // бет жаңартылды
    let c: RealtimeChannel | null = null, off = false, t = 0;
    (async () => {
      const me = await newKeys(), nm = await secretName(me.priv, pub);
      c = open(await pairName(pub)); if (off) return;
      c.on('broadcast', { event: 'ok' }, ({ payload }) => {
        clearTimeout(t);
        if ((payload as { pub: string }).pub !== me.pub) { setStatus('taken'); return; }
        keep.set('fs-rc-phone', nm); keep.set('fs-rc-pub', pub); setName(nm);
      }).subscribe((s) => { if (s === 'SUBSCRIBED') { void c!.send({ type: 'broadcast', event: 'hello', payload: { pub: me.pub } }); t = window.setTimeout(() => setStatus('taken'), 8000); } });
    })().catch(() => setStatus('none'));
    return () => { off = true; clearTimeout(t); if (c) void sb.removeChannel(c); };
  }, []);
  const send = useCallback((c: Cmd) => { void ch.current?.send({ type: 'broadcast', event: 'c', payload: c }); }, []);
  useEffect(() => {
    if (!name) return;
    const c = open(name)
      .on('broadcast', { event: 's' }, ({ payload }) => { setSt(payload as RemoteState); setSeen(Date.now()); setStatus('on'); })
      .on('broadcast', { event: 'bye' }, () => { keep.set('fs-rc-phone', null); setStatus('bye'); })
      .subscribe((s) => { if (s === 'SUBSCRIBED') send({ c: 'hi' }); });
    ch.current = c;
    const v = () => { if (!document.hidden) send({ c: 'hi' }); };
    document.addEventListener('visibilitychange', v);
    const t = setTimeout(() => setStatus((x) => (x === 'pair' ? 'bye' : x)), 12000); // тақта жабылған
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', v); ch.current = null; void sb.removeChannel(c); };
  }, [name, send]);
  return { status, st, seen, send };
}
