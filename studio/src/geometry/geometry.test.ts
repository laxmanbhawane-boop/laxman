import { describe, expect, it } from 'vitest';
import {
  checkPlan, extendWall, formatLength, idMaker, judgeRoom, parseLength, parsePoint, parseRoomSize,
  roomSizes, samplePlan, trimWall, wallsFromRooms, zoneOf, type Room, type Wall,
} from './index';

const room = (id: string, x: number, y: number, w: number, h: number, extra: Partial<Room> = {}): Room => ({
  id, type: 'living', label: id, x, y, w, h, ...extra,
});

describe('lengths', () => {
  it.each([
    ["12'6\"", 12.5], ["12' 6", 12.5], ['12ft 6in', 12.5], ["12'-6\"", 12.5], ["12'", 12], ['6"', 0.5],
    ['6in', 0.5], ['304.8mm', 1], ['30.48cm', 1], ['0.3048m', 1], ['12', 12], ["-2'6\"", -2.5], ['1mm', 1 / 304.8],
  ])('reads %s', (s, ft) => expect(parseLength(s)).toBeCloseTo(ft, 9));

  it('reads bare numbers in metres when the plan is metric', () => {
    expect(parseLength('3.048', 'm')).toBeCloseTo(10, 9);
  });

  it.each(['', 'abc', "12'x", '1.2.3'])('rejects %j', (s) => expect(parseLength(s)).toBeNaN());

  it('reads the fractions it prints', () => {
    expect(parseLength('4\u00bd\u2033')).toBeCloseTo(0.375, 12);
    expect(parseLength('12\u20326\u215d\u2033')).toBeCloseTo(12 + 6.625 / 12, 12);
  });

  it('formats to the nearest eighth of an inch', () => {
    expect(formatLength(12.5)).toBe('12\u20326\u2033');
    expect(formatLength(0.375)).toBe('4\u00bd\u2033');
    expect(formatLength(10)).toBe('10\u2032');
    expect(formatLength(11.9999)).toBe('12\u2032');
    expect(formatLength(1, 'm')).toBe('305 mm');
    expect(formatLength(10, 'm')).toBe('3.048 m');
  });

  it('round-trips through format and parse to the eighth of an inch', () => {
    for (let i = 0; i < 200; i++) {
      const ft = Math.round(Math.random() * 40 * 96) / 96;
      const back = parseLength(formatLength(ft));
      expect(back).toBeCloseTo(ft, 6);
    }
  });
});

describe('typed points', () => {
  const base = { x: 10, y: 10 };
  it('polar: 0 is right, 90 is up', () => {
    expect(parsePoint("@12'6\"<0", base)).toEqual({ x: 22.5, y: 10 });
    const up = parsePoint('@5<90', base)!;
    expect(up.x).toBeCloseTo(10, 12);
    expect(up.y).toBeCloseTo(5, 12);
  });
  it('relative x,y has y up', () => expect(parsePoint("@5',-3'", base)).toEqual({ x: 15, y: 13 }));
  it('absolute x,y is as on the plan', () => expect(parsePoint("2',3'", null)).toEqual({ x: 2, y: 3 }));
  it('a bare length goes towards the pointer', () => {
    const p = parsePoint("12'6\"", base, { x: 10, y: 100 })!;
    expect(p.x).toBeCloseTo(10, 12);
    expect(p.y).toBeCloseTo(22.5, 12);
  });
  it('needs a base for relative input', () => expect(parsePoint('@5<0', null)).toBeNull());
  it('reads a room size', () => {
    expect(parseRoomSize("12'6x10'")).toEqual({ w: 12.5, h: 10 });
    expect(parseRoomSize('3048mm \u00d7 10')).toEqual({ w: 10, h: 10 });
    expect(parseRoomSize('12')).toBeNull();
  });
});

describe('walls from inside sizes', () => {
  it('puts a lone room inside four outer walls without changing its inside size', () => {
    const r = room('a', 0, 0, 12.5, 10);
    const walls = wallsFromRooms([r], 0.75, idMaker('w'));
    expect(walls).toHaveLength(4);
    const s = roomSizes(r, walls);
    expect(s.inside).toEqual({ w: 12.5, h: 10 });
    expect(s.walls).toEqual({ n: 0.75, s: 0.75, w: 0.75, e: 0.75 });
    expect(s.centre).toEqual({ w: 13.25, h: 10.75 });
    expect(s.outside).toEqual({ w: 14, h: 11.5 });
    expect(checkPlan({ rooms: [r], walls })).toEqual([]);
  });

  it('fills the gap between two rooms with one partition exactly as thick as the gap', () => {
    const a = room('a', 0, 0, 10, 10);
    const b = room('b', 10.375, 0, 8, 10);
    const walls = wallsFromRooms([a, b], 0.75, idMaker('w'));
    const parts = walls.filter((w) => w.t === 0.375);
    expect(parts).toHaveLength(1);
    expect(parts[0]).toMatchObject({ x1: 10.1875, x2: 10.1875, y1: 0, y2: 10 });
    expect(roomSizes(a, walls).walls.e).toBe(0.375);
    expect(roomSizes(b, walls).walls.w).toBe(0.375);
    expect(checkPlan({ rooms: [a, b], walls })).toEqual([]);
  });

  it('leaves touching rooms open to each other', () => {
    const a = room('a', 0, 0, 10, 10);
    const b = room('b', 10, 0, 8, 10);
    const walls = wallsFromRooms([a, b], 0.75, idMaker('w'));
    expect(roomSizes(a, walls).walls.e).toBe(0);
    expect(checkPlan({ rooms: [a, b], walls })).toEqual([]);
  });

  it('builds the H903 sketch with every edge on a wall face and nothing cutting into a room', () => {
    const plan = { ...samplePlan().floors[0]!, north: 0 };
    expect(plan.rooms).toHaveLength(9);
    expect(checkPlan(plan)).toEqual([]);
    for (const r of plan.rooms) {
      const s = roomSizes(r, plan.walls);
      for (const t of Object.values(s.walls)) expect([0.375, 0.75]).toContain(t);
    }
    // Shared lines become single walls: 4 horizontal + 4 vertical lines in a 3 x 3 grid.
    const hz = plan.walls.filter((w) => w.y1 === w.y2);
    expect(new Set(hz.map((w) => `${w.y1}|${w.t}`)).size).toBe(4);
    const vt = plan.walls.filter((w) => w.x1 === w.x2);
    expect(new Set(vt.map((w) => `${w.x1}|${w.t}`)).size).toBe(4);
  });

  it('keeps inside sizes exact when the outer wall thickness changes', () => {
    const plan = { ...samplePlan().floors[0]!, north: 0 };
    const thick = wallsFromRooms(plan.rooms, 1, idMaker('w'));
    for (const r of plan.rooms) expect(roomSizes(r, thick).inside).toEqual({ w: r.w, h: r.h });
    expect(checkPlan({ rooms: plan.rooms, walls: thick })).toEqual([]);
  });

  it('closes outer corners: the outside size of the whole flat is exact', () => {
    const plan = { ...samplePlan().floors[0]!, north: 0 };
    const xs = plan.walls.flatMap((w) => (w.y1 === w.y2 ? [w.x1, w.x2] : [w.x1 - w.t / 2, w.x1 + w.t / 2]));
    const ys = plan.walls.flatMap((w) => (w.x1 === w.x2 ? [w.y1, w.y2] : [w.y1 - w.t / 2, w.y1 + w.t / 2]));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(32.75 + 1.5, 9);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(33.75 + 1.5, 9);
  });

  it('reports walls cutting into rooms and rooms on top of each other', () => {
    const a = room('a', 0, 0, 10, 10);
    const bad: Wall = { id: 'x', x1: 5, y1: -1, x2: 5, y2: 4, t: 0.5 };
    const kinds = checkPlan({ rooms: [a, room('b', 8, 8, 4, 4)], walls: [bad] }).map((i) => i.kind);
    expect(kinds).toContain('intrusion');
    expect(kinds).toContain('room-overlap');
    expect(kinds).toContain('open-edge');
  });
});

describe('trim and extend', () => {
  const cross = (): Wall[] => [
    { id: 'h', x1: 0, y1: 5, x2: 20, y2: 5, t: 0.375 },
    { id: 'v1', x1: 5, y1: 0, x2: 5, y2: 10, t: 0.375 },
    { id: 'v2', x1: 15, y1: 0, x2: 15, y2: 10, t: 0.375 },
  ];
  it('removes the part between the two nearest crossing walls', () => {
    const r = trimWall(cross(), 'h', { x: 10, y: 5 }, idMaker('n'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const hs = r.walls.filter((w) => w.y1 === 5 && w.y2 === 5);
    expect(hs.map((w) => [w.x1, w.x2])).toEqual([[0, 5], [15, 20]]);
  });
  it('removes a partition piece that runs between two walls it ends against', () => {
    const walls: Wall[] = [
      { id: 'top', x1: 0, y1: 0, x2: 20, y2: 0, t: 0.375 },
      { id: 'bottom', x1: 0, y1: 10, x2: 20, y2: 10, t: 0.375 },
      { id: 'v', x1: 10, y1: 0.1875, x2: 10, y2: 9.8125, t: 0.375 },
    ];
    const r = trimWall(walls, 'v', { x: 10, y: 5 }, idMaker('n'));
    expect(r.ok && r.walls.map((w) => w.id)).toEqual(['top', 'bottom']);
    expect(r.message).toMatch(/whole wall/);
  });
  it('keeps the far piece when only one end is bounded', () => {
    const walls: Wall[] = [
      { id: 'top', x1: 0, y1: 0, x2: 20, y2: 0, t: 0.375 },
      { id: 'mid', x1: 0, y1: 5, x2: 20, y2: 5, t: 0.375 },
      { id: 'v', x1: 10, y1: 0.1875, x2: 10, y2: 9, t: 0.375 },
    ];
    const r = trimWall(walls, 'v', { x: 10, y: 7 }, idMaker('n'));
    expect(r.ok && r.walls.find((w) => w.id === 'n1')).toMatchObject({ y1: 0.1875, y2: 5 });
  });
  it('removes a wall that crosses nothing', () => {
    const r = trimWall([{ id: 'a', x1: 0, y1: 0, x2: 1, y2: 0, t: 0.375 }], 'a', { x: 0.5, y: 0 }, idMaker('n'));
    expect(r.ok && r.walls).toEqual([]);
  });
  it('extends the nearer end to the next wall in line', () => {
    const walls: Wall[] = [
      { id: 'a', x1: 0, y1: 5, x2: 8, y2: 5, t: 0.375 },
      { id: 'v', x1: 12.5, y1: 0, x2: 12.5, y2: 10, t: 0.375 },
    ];
    const r = extendWall(walls, 'a', { x: 7, y: 5 });
    expect(r.ok && r.walls[0]).toMatchObject({ x1: 0, x2: 12.5 });
  });
  it('says so when nothing is in line', () => {
    const r = extendWall([{ id: 'a', x1: 0, y1: 0, x2: 1, y2: 0, t: 0.375 }], 'a', { x: 1, y: 0 });
    expect(r.ok).toBe(false);
  });
});

describe('Vastu zones', () => {
  const box = { x: 0, y: 0, w: 30, h: 30 };
  it.each([
    [15, 1, 'N'], [29, 1, 'NE'], [29, 15, 'E'], [29, 29, 'SE'], [15, 29, 'S'], [1, 29, 'SW'], [1, 15, 'W'], [1, 1, 'NW'], [15, 15, 'C'],
  ])('(%d, %d) is %s with north up', (x, y, z) => expect(zoneOf(box, { x, y })).toBe(z));

  it('turns with the north setting', () => {
    expect(zoneOf(box, { x: 15, y: 1 }, 90)).toBe('W');
    expect(zoneOf(box, { x: 29, y: 15 }, 90)).toBe('N');
  });

  it('judges the H903 sketch: master south-west and kitchen south-east are good', () => {
    const plan = { ...samplePlan().floors[0]!, north: 0 };
    const by = (label: string) => judgeRoom(plan, plan.rooms.find((r) => r.label === label)!)!;
    expect(by('Master bedroom')).toMatchObject({ zone: 'SW', verdict: 'good' });
    expect(by('Kitchen')).toMatchObject({ zone: 'SE', verdict: 'good' });
    expect(by('Balcony')).toMatchObject({ zone: 'NE', verdict: 'good' });
    expect(by('Passage').zone).toBe('C');
  });
});
