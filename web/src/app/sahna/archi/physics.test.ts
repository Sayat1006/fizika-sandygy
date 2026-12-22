import { describe, expect, it } from 'vitest';
import { V0, forces } from './physics';

describe('Архимед күші сахнасы', () => {
  it('суда тас 50 Н-нан 30 Н-ға жеңілдейді', () => { expect(forces('stone', 'water', -1).P).toBeCloseTo(50); const f = forces('stone', 'water', 0.3); expect(f.Fa).toBeCloseTo(1000 * 10 * V0); expect(f.P).toBeCloseTo(30); });
  it('толық батқан соң күш тереңдікке тәуелсіз және қысым айырмасына тең', () => { for (const h of [0, 0.2, 0.5]) { const f = forces('stone', 'water', h); expect(f.Fa).toBeCloseTo(20); expect(f.Fbot - f.Ftop).toBeCloseTo(f.Fa); } });
  it('дененің тығыздығына тәуелсіз, сұйықтікіне тәуелді', () => { expect(forces('iron', 'water', 0.2).Fa).toBeCloseTo(forces('stone', 'water', 0.2).Fa); expect(forces('stone', 'dead', 0.2).Fa).toBeCloseTo(24.8); expect(forces('stone', 'kero', 0.2).Fa).toBeCloseTo(16); });
  it('презентациядағы B есебі: алюминий 5,4 Н → 3,4 Н', () => { const k = Math.cbrt(2e-4 / V0), f = forces('alu', 'water', 0.2, k); expect(f.mg).toBeCloseTo(5.4); expect(f.P).toBeCloseTo(3.4); });
});
