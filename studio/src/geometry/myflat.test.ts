import { describe, expect, it } from 'vitest';
import { checkPlan, judgeRoom, myFlatPlan, overlappingWalls, roomSizes } from './index';

describe('flat H903, 9th floor, rebuilt from the drawing', () => {
  const f = myFlatPlan().floors[0]!;
  const room = (label: string) => f.rooms.find((r) => r.label === label)!;
  it('keeps the inside sizes printed on the drawing', () => {
    expect([room('Master bedroom').w, room('Master bedroom').h]).toEqual([10, 10]);
    expect([room('Bedroom').w, room('Bedroom').h]).toEqual([10, 10]);
    expect(room('Kitchen').w).toBe(10);
    expect(room('Kitchen').h).toBeCloseTo(11 + 2 / 12, 12);
    expect(room('Living room').w).toBe(13);
    expect(room('Living room').h).toBeCloseTo(17 + 2 / 12, 12);
    expect([room('Balcony').w, room('Balcony').h]).toEqual([6, 7]);
  });
  it('is a clean drawing: no doubled walls, no gaps, nothing cutting into rooms', () => {
    expect(checkPlan(f)).toEqual([]);
    expect(overlappingWalls(f.walls)).toEqual([]);
  });
  it('uses 4½ inch partitions and 9 inch outer walls only', () => {
    expect(new Set(f.walls.map((w) => w.t))).toEqual(new Set([0.375, 0.75]));
    expect(roomSizes(room('Master bedroom'), f.walls).walls.e).toBe(0.75);
    expect(roomSizes(room('Bedroom'), f.walls).walls.w).toBe(0.375);
  });
  it('keeps every piece of furniture inside a room', () => {
    for (const it of f.items.filter((i) => i.kind !== 'mdoor')) {
      const turned = Math.round(it.rot / 90) % 2 === 1;
      const hx = (turned ? it.d : it.w) / 2;
      const hy = (turned ? it.w : it.d) / 2;
      const inside = f.rooms.some((r) => it.x - hx >= r.x - 1e-9 && it.x + hx <= r.x + r.w + 1e-9 && it.y - hy >= r.y - 1e-9 && it.y + hy <= r.y + r.h + 1e-9);
      expect(inside, it.kind).toBe(true);
    }
  });
  it('seats the main door in the lobby west wall', () => {
    const door = f.items.find((i) => i.kind === 'mdoor')!;
    expect(door.x).toBeCloseTo(room('Passage / lobby').x - 0.375, 9);
  });
  it('puts the balcony beside the living room on the south-east, level with its south wall', () => {
    const l = room('Living room');
    const b = room('Balcony');
    expect(b.x).toBeCloseTo(l.x + l.w + 0.375, 9);
    expect(b.y + b.h).toBeCloseTo(l.y + l.h, 9);
    expect(judgeRoom({ rooms: f.rooms, north: 0 }, b)!.zone).toBe('SE');
  });
  it('gives Vastu verdicts for every room', () => {
    for (const r of f.rooms) expect(judgeRoom({ rooms: f.rooms, north: 0 }, r)).not.toBeNull();
  });
});
