import { describe, expect, it } from 'vitest';
import { buildReport, fastest, makeTeams, matchName, peopleOf, stageAt, stageByTime, teamScore, wayOf, weak } from './lesson';
import { shortName } from './names';
import type { Answer, LiveQuestion, Participant } from './live';

const list = [{ n: 1, name: 'Айгүл С.' }, { n: 2, name: 'Дамир О.' }, { n: 3, name: 'Айгүл Т.' }];
const q: LiveQuestion = { id: 'q1', text: '?', kind: 'choice', options: ['5 Н', '10 Н', '15 Н', '20 Н'], correct: '10 Н', open: false, reveal: true };
const ph = [{ id: 'x', name: 'Серікова Айгүл' }, { id: 'y', name: 'Асан' }] as Participant[];
const ans = [{ qid: 'q1', participant_id: 'x', answer: '10 Н', created_at: '2026-12-22T05:00:02Z' }, { qid: 'q1', participant_id: 'y', answer: '5 Н', created_at: '2026-12-22T05:00:01Z' }] as Answer[];

describe('lesson', () => {
  it('жол таңдалған ұзақтыққа келтіріледі', () => {
    const w = wayOf([{ s: 'a', a: 0, b: 5, f: 1, l: 3, d: [] }, { s: 'b', a: 5, b: 45, f: 4, l: 9, d: [] }], null, 40);
    expect(w[1].to).toBe(40); expect(stageAt(w, 2)).toBe(0); expect(stageAt(w, 3)).toBe(1); expect(stageByTime(w, 20)).toBe(1); expect(stageByTime(w, 99)).toBe(1);
  });
  it('есім тізімге бірмәнді болса ғана жалғанады', () => {
    expect(matchName('Серікова Айгүл', list)?.n).toBe(1); expect(matchName('дамир', list)?.n).toBe(2); expect(matchName('Айгүл', list)).toBeNull(); expect(matchName('Айгүл К.', list)).toBeNull();
  });
  it('телефон мен карточка бір қорытындыға жиналады', () => {
    const cards = { q1: { 2: 'C', 3: 'B' } }, p = peopleOf(list, ph, cards);
    expect(p.length).toBe(4);
    const r = buildReport([q], p, ans, cards);
    expect(r.people.map((x) => x.a[0])).toEqual([1, 0, 1, 0]); expect(r.people[1].w).toEqual({ 0: '15 Н' }); expect(weak(r)[0].k).toBe(0.5);
    expect(fastest(q, p, ans)).toEqual(['Айгүл С.']);
    const t = makeTeams(2, p); expect(t.flatMap((x) => x.ids).sort()).toEqual(p.map((x) => x.id).sort());
    expect(teamScore({ name: '', ids: ['c1', 'c2'], bonus: 1 }, [q], p, ans, cards)).toBe(6);
  });
  it('тізімнен тек қысқа есім қалады', () => {
    expect(shortName('12. Серікова Айгүл Маратқызы')).toBe('Айгүл С.'); expect(shortName('Айгүл С.')).toBe('Айгүл С.'); expect(shortName('Дамир')).toBe('Дамир'); expect(shortName('  ')).toBe('');
  });
});
