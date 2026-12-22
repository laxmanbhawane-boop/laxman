import { describe, expect, it } from 'vitest';
import { carpetTotal, houseNumber, myFlatPlan, reduce, vastuScore } from './index';

describe('house numbers', () => {
  it('reduces to one digit', () => {
    expect(reduce(12)).toEqual({ value: 3, steps: [12, 3] });
    expect(reduce(99)).toEqual({ value: 9, steps: [99, 18, 9] });
  });
  it('D 1301: 5 from the digits, 9 with the wing letter in both systems', () => {
    expect(houseNumber('D 1301')).toEqual({ text: 'D 1301', value: 5, working: '1 + 3 + 0 + 1 = 5', withLetters: { letters: 'D', chaldean: 9, pythagorean: 9 } });
  });
  it('H903: 3 from the digits; with H the two letter systems disagree (8 and 2)', () => {
    expect(houseNumber('h-903')).toEqual({ text: 'H-903', value: 3, working: '9 + 0 + 3 = 12 → 3', withLetters: { letters: 'H', chaldean: 8, pythagorean: 2 } });
  });
  it('a number with no letters', () => expect(houseNumber('1301')!.withLetters).toBeNull());
  it('nothing to read', () => expect(houseNumber(' - ')).toBeNull());
});

describe('flat comparison figures', () => {
  const p = myFlatPlan();
  it('carries the flat number', () => expect(p.flatNo).toBe('H903'));
  it('adds up the carpet area of every room', () => {
    expect(carpetTotal(p)).toBeCloseTo(p.floors[0]!.rooms.reduce((s, r) => s + r.w * r.h, 0), 9);
  });
  it('scores Vastu out of 100 and names the rooms to avoid', () => {
    const s = vastuScore(p);
    expect(s.score).toBeGreaterThan(0);
    expect(s.score).toBeLessThan(100);
    expect(s.avoidRooms).toEqual(expect.arrayContaining(['Kitchen', 'Living room']));
  });
});
