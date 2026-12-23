import type { DownloadRow } from '../lib/data';

/* Әкімші беттеріне ортақ ұсақ көмекшілер */
export const tm = (s: string) => new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export type Row = DownloadRow & { user_id: string; created_at: string; ip?: string | null };
export interface Block { user_id: string; reason: string | null; created_at: string }
/** 8 701… / +7 701… → WhatsApp сілтемесі; нөмір толық болмаса — бос */
export const waLink = (phone?: string) => { let d = (phone || '').replace(/\D/g, ''); if (d.length === 10) d = '7' + d; d = d.replace(/^8/, '7'); return d.length === 11 ? `https://wa.me/${d}` : ''; };
/** Өтінім неше күн күтіп тұр */
export const waited = (iso: string, now = Date.now()) => { const n = Math.floor((now - Date.parse(iso)) / 864e5); return n < 1 ? 'бүгін' : n === 1 ? 'кеше' : `${n} күн бұрын`; };
