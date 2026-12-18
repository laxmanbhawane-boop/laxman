import { describe, expect, it } from 'vitest';
import { checkPlan, importPrototype, PlanError, readPlan, roomSizes, samplePlan } from './index';

describe('reading saved plans', () => {
  it('round-trips the sample through JSON', () => {
    const p = samplePlan();
    expect(readPlan(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it.each([
    [null, 'not a plan'],
    [{ v: 2, rooms: [], walls: [] }, 'version'],
    [{ v: 1, rooms: [{ x: 0, y: 0, w: -1, h: 2 }], walls: [] }, 'Room 1'],
    [{ v: 1, rooms: [], walls: [{ x1: 0, y1: 0, x2: 1, y2: 'a', t: 1 }] }, 'Wall 1'],
  ])('rejects damaged input %#', (input, msg) => {
    expect(() => readPlan(input)).toThrow(PlanError);
    expect(() => readPlan(input)).toThrow(new RegExp(msg));
  });
  it('replaces an unknown room type with a passage and trims long names', () => {
    const p = readPlan({ v: 1, name: 'x'.repeat(500), rooms: [{ type: 'spaceship', x: 0, y: 0, w: 1, h: 1 }], walls: [] });
    expect(p.rooms[0]?.type).toBe('passage');
    expect(p.name).toHaveLength(120);
  });
});

describe('importing from the first prototype', () => {
  const proto = {
    app: 'vastu-plan-studio', v: 3, inner: true, name: 'Flat H903', units: 'ft', north: 0, wt: 0.75,
    rooms: [
      { id: 'r1', type: 'kitchen', label: 'Kitchen', x: 0, y: 0, w: 10, h: 8 },
      { id: 'r2', type: 'living', label: 'Living room', x: 10.375, y: 0, w: 14, h: 12 },
      { id: 'r3', type: 'pooja', label: 'Round', x: 0, y: 20, w: 4, h: 4, shape: 'ellipse' },
    ],
    walls: [{ id: 'w1' }], furn: [{}, {}], marks: [{}],
  };
  it('brings in rectangular rooms with their inside sizes and rebuilds walls', () => {
    const { plan, notes } = importPrototype(proto);
    expect(plan.rooms.map((r) => [r.label, r.w, r.h])).toEqual([['Kitchen', 10, 8], ['Living room', 14, 12]]);
    expect(checkPlan(plan)).toEqual([]);
    expect(roomSizes(plan.rooms[0]!, plan.walls).walls.e).toBe(0.375);
    expect(notes.join(' | ')).toMatch(/1 curved or round room was left out.*2 furniture.*1 Vastu markers.*Walls were rebuilt/);
  });
  it('asks for a re-save when rooms still use the old centre-line sizes', () => {
    expect(() => importPrototype({ ...proto, inner: undefined })).toThrow(/inside sizes/);
  });
});
