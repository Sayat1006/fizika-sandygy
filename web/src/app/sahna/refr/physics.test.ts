import { describe, expect, it } from 'vitest';
import { critical, image, into, out, reflect, speed } from './physics';
describe('жарықтың сынуы', () => {
  it('есеп: 45°, шыны → 28°', () => expect(into(45, 1.5)).toBeCloseTo(28.1, 1));
  it('сәуле кері жүреді', () => expect(out(into(60, 1.33), 1.33)).toBeCloseTo(60));
  it('судың шекті бұрышы ≈ 48,8°', () => { expect(critical(1.33)).toBeCloseTo(48.75, 1); expect(out(49, 1.33)).toBeNull(); expect(reflect(1.33, 49, 1)).toBe(1); });
  it('шынысындағы жылдамдық 200 мың км/с', () => expect(speed(1.5)).toBe(200));
  it('тік қарағанда 2 м тереңдік 1,5 м болып көрінеді', () => expect(image(2, 0.6, 1.33)[1]).toBeCloseTo(1.5, 1));
});
