import { describe, expect, it } from 'vitest';
import { arcOf, centreLength, checkPlan, joinOverlapping, overlappingWalls, snapPoint, trimWall, wallMid, wallOutline, type Wall } from './index';

describe('curved walls', () => {
  // A half circle of radius 5 from (0,0) to (10,0), bowing upwards on screen.
  const half: Wall = { id: 'a', x1: 0, y1: 0, x2: 10, y2: 0, t: 0.375, bulge: 5 };
  it('finds the circle', () => {
    const a = arcOf(half)!;
    expect(a.r).toBeCloseTo(5, 9);
    expect(a.cx).toBeCloseTo(5, 9);
    expect(a.cy).toBeCloseTo(0, 9);
    expect(a.sweep).toBeCloseTo(Math.PI, 9);
  });
  it('measures along the arc', () => expect(centreLength(half)).toBeCloseTo(5 * Math.PI, 9));
  it('a positive bulge bows to the left of end 1 to end 2 (up on screen here)', () => {
    expect(wallMid(half).y).toBeCloseTo(-5, 9);
  });
  it('goes round the right way for a half circle bowing either way', () => {
    for (const b of [5, -5, 2, -2]) {
      const w = { ...half, bulge: b };
      const a = arcOf(w)!;
      const midAng = a.a1 + a.dir * a.sweep / 2;
      expect(a.cx + a.r * Math.cos(midAng)).toBeCloseTo(wallMid(w).x, 9);
      expect(a.cy + a.r * Math.sin(midAng)).toBeCloseTo(wallMid(w).y, 9);
    }
  });
  it('a tiny bulge is straight', () => expect(arcOf({ ...half, bulge: 0.01 })).toBeNull());
  it('draws as a ring segment', () => expect(wallOutline(half)).toMatch(/^M.*A5\.1875 5\.1875 .*A4\.8125 4\.8125 .*Z$/));
  it('snaps to its middle and onto the arc', () => {
    expect(snapPoint({ x: 5.1, y: -4.9 }, { rooms: [], walls: [half] }, 0.5)!.kind).toBe('Middle');
    const s = snapPoint({ x: 5 + 5.1 * Math.cos(-2.5), y: 5.1 * Math.sin(-2.5) }, { rooms: [], walls: [half] }, 0.5)!;
    expect(s.kind).toBe('On wall');
    expect(Math.hypot(s.x - 5, s.y)).toBeCloseTo(5, 9);
  });
  it('is not trimmed', () => expect(trimWall([half], 'a', { x: 5, y: -5 }, () => 'n').ok).toBe(false));
});

describe('walls drawn twice', () => {
  const a: Wall = { id: 'a', x1: 0, y1: 0, x2: 10, y2: 0, t: 0.375 };
  it('finds a wall drawn over another on the same line', () => {
    const o = overlappingWalls([a, { id: 'b', x1: 6, y1: 0, x2: 14, y2: 0, t: 0.75, type: 'brick9' }]);
    expect(o).toHaveLength(1);
    expect(o[0]).toMatchObject({ sameLine: true });
    expect(o[0]!.overlap).toBeCloseTo(4, 9);
  });
  it('finds walls overlapping side by side', () => {
    const o = overlappingWalls([a, { id: 'b', x1: 2, y1: 0.2, x2: 8, y2: 0.2, t: 0.375 }]);
    expect(o[0]).toMatchObject({ sameLine: false });
    expect(checkPlan({ rooms: [], walls: [a, { id: 'b', x1: 2, y1: 0.2, x2: 8, y2: 0.2, t: 0.375 }] })[0]!.kind).toBe('wall-overlap');
  });
  it('ignores walls that only meet end to end, cross, or run apart', () => {
    expect(overlappingWalls([a, { id: 'b', x1: 10, y1: 0, x2: 20, y2: 0, t: 0.375 }])).toEqual([]);
    expect(overlappingWalls([a, { id: 'b', x1: 5, y1: -5, x2: 5, y2: 5, t: 0.375 }])).toEqual([]);
    expect(overlappingWalls([a, { id: 'b', x1: 0, y1: 1, x2: 10, y2: 1, t: 0.375 }])).toEqual([]);
  });
  it('joins same-line walls into one, the thicker winning', () => {
    const r = joinOverlapping([a, { id: 'b', x1: 14, y1: 0, x2: 6, y2: 0, t: 0.75, type: 'brick9' }, { id: 'c', x1: 3, y1: 0, x2: 4, y2: 0, t: 0.375 }]);
    expect(r.removed).toBe(2);
    expect(r.walls).toEqual([{ id: 'a', x1: 0, y1: 0, x2: 14, y2: 0, t: 0.75, type: 'brick9' }]);
  });
  it('drops a wall drawn inside a room wall, keeping the room wall as it was', () => {
    const room: Wall = { id: 'r', x1: -0.375, y1: -0.375, x2: 20, y2: -0.375, t: 0.75, type: 'brick9', fromRoom: true };
    const r = joinOverlapping([room, { id: 'h', x1: 2, y1: -0.375, x2: 8, y2: -0.375, t: 0.375 }]);
    expect(r).toEqual({ walls: [room], removed: 1 });
  });
  it('leaves side-by-side overlaps for the user', () => {
    const r = joinOverlapping([a, { id: 'b', x1: 2, y1: 0.2, x2: 8, y2: 0.2, t: 0.375 }]);
    expect(r.removed).toBe(0);
  });
});

import { initialDraft, typeText, type Effect } from './index';
describe('drafting commands', () => {
  const run = (inputs: string[]) => {
    let s = initialDraft();
    const fx: Effect[] = [];
    for (const t of inputs) {
      const r = typeText(s, t, { x: 100, y: 0 }, 'ft');
      s = r.state;
      fx.push(...r.effects);
    }
    return { s, fx };
  };
  it('DIM takes two points and ends', () => {
    const { s, fx } = run(['DIM', '0,0', "@12'6\"<0"]);
    expect(fx).toContainEqual({ k: 'dim', x1: 0, y1: 0, x2: 12.5, y2: 0 });
    expect(s.chain).toBeNull();
  });
  it('TEXT takes one point', () => expect(run(['TEXT', '3,4']).fx).toContainEqual({ k: 'text', x: 3, y: 4 }));
  it('PIPE runs on from point to point', () => {
    const { fx } = run(['PIPE', '0,0', '@5<0', '@5<90']);
    expect(fx.filter((e) => e.k === 'line')).toHaveLength(2);
  });
  it('ARC draws curved walls and closes', () => {
    const { fx } = run(['ARC', '0,0', '@10<0', '@10<90', 'C']);
    expect(fx.filter((e) => e.k === 'arc')).toHaveLength(3);
  });
  it('JOIN and CHECK', () => {
    const { fx } = run(['JOIN', 'CHECK']);
    expect(fx).toContainEqual({ k: 'join' });
    expect(fx).toContainEqual({ k: 'check' });
  });
});
