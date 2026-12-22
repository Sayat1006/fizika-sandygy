import { describe, expect, it } from 'vitest';
import { RE, circ, period, shoot, spin, toss } from './physics';
describe('жасанды серік', () => {
  it('бірінші ғарыштық жылдамдық 7,9 км/с', () => expect(circ(0)).toBeCloseTo(7.9, 1));
  it('300 км биіктікте 7,7 км/с, период 1,5 сағат', () => { expect(circ(300)).toBeCloseTo(7.7, 1); expect(period(300)).toBeCloseTo(1.5, 1); });
  it('геостационар орбита: 36 000 км, 24 сағат', () => expect(period(35786)).toBeCloseTo(23.93, 1));
  it('Ньютон зеңбірегі: 3 пен 6 км/с — құлайды, 7,9 мен 10 — орбита, 11,2 — кетеді', () => { expect([3, 6, 7.9, 10, 11.2].map((v) => shoot(v).end)).toEqual(['fall', 'fall', 'orbit', 'orbit', 'away']); });
  it('7,9 км/с орбитасы шеңберге жақын, жерге тимейді', () => { const r = shoot(7.9).path.map((p) => Math.hypot(...p)); expect(Math.min(...r)).toBeGreaterThan(RE + 150); expect(Math.max(...r) / Math.min(...r)).toBeLessThan(1.1); });
  it('лақтыру: алыстық жылдамдыққа тура пропорционал', () => { expect(toss(20, 20).s).toBeCloseTo(2 * toss(10, 20).s, 6); expect(toss(10, 20).t).toBeCloseTo(2.02, 1); });
  it('Байқоңырда Жер шығысқа 0,32 км/с, экваторда 0,46', () => { expect(spin(46)).toBeCloseTo(0.32, 2); expect(spin(0)).toBeCloseTo(0.465, 2); });
});
