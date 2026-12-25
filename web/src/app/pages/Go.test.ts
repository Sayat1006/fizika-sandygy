import { describe, expect, it } from 'vitest';
import { goTo } from './Go';

describe('файлдардағы сілтемелер', () => {
  it('сабақтың өз құралын ашады', () => {
    expect(goTo('8-37', 'oiyn')).toBe('/oiyn/sham?v=8&n=37');
    expect(goTo('10-zhmb-3-7', 'home')).toBe('/oiyn/dop?home');
    expect(goTo('8-37', 'sahna')).toBe('/board?v=8&n=37&scene=1');
    expect(goTo('8-37', 'missiya')).toBe('/missiya');
    expect(goTo('9-5', 'missiya')).toBe('/board?v=9&n=5&mission=1');
    expect(goTo('7-61', 'g7-9')).toBe('/lab/experiments/g7-9');
  });
  it('қате сілтеме ойындар бетіне апарады', () => {
    for (const x of ['', '12-3', '8-37/..', '8-1']) expect(goTo(x, 'oiyn')).toBe('/oiyn');
  });
});
