import { describe, expect, it } from 'vitest';
import { waLink, waited } from './adminLib';

describe('әкімші көмекшілері', () => {
  it('телефоннан WhatsApp сілтемесі', () => {
    for (const p of ['+7 701 000 00 00', '8 701 000 00 00', '7010000000']) expect(waLink(p)).toBe('https://wa.me/77010000000');
    for (const p of ['8701', '', undefined]) expect(waLink(p)).toBe('');
  });
  it('өтінім неше күн күтіп тұр', () => {
    const now = Date.parse('2026-12-23T12:00:00Z');
    expect(waited('2026-12-23T08:00:00Z', now)).toBe('бүгін'); expect(waited('2026-12-22T08:00:00Z', now)).toBe('кеше'); expect(waited('2026-11-23T08:00:00Z', now)).toBe('30 күн бұрын');
  });
});
