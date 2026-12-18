import { describe, expect, it } from 'vitest';
import { checkPlan, importPrototype, PlanError, readPlan, roomSizes, samplePlan } from './index';

describe('reading saved plans', () => {
  it('round-trips the sample through JSON', () => {
    const p = samplePlan();
    expect(readPlan(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
  it.each([
    [null, 'not a plan'],
    [{ v: 3, floors: [] }, 'newer version'],
    [{ v: 2, floors: [] }, 'no floors'],
    [{ v: 1, rooms: [{ x: 0, y: 0, w: -1, h: 2 }], walls: [] }, 'Room 1'],
    [{ v: 1, rooms: [], walls: [{ x1: 0, y1: 0, x2: 1, y2: 'a', t: 1 }] }, 'Wall 1'],
    [{ v: 2, floors: [{ items: [{ kind: 'sofa3', x: 0, y: 0, w: 0, d: 3 }] }] }, 'Item 1'],
  ])('rejects damaged input %#', (input, msg) => {
    expect(() => readPlan(input)).toThrow(PlanError);
    expect(() => readPlan(input)).toThrow(new RegExp(msg));
  });
  it('replaces an unknown room type with a passage and trims long names', () => {
    const p = readPlan({ v: 1, name: 'x'.repeat(500), rooms: [{ type: 'spaceship', x: 0, y: 0, w: 1, h: 1 }], walls: [] });
    expect(p.floors[0]?.rooms[0]?.type).toBe('passage');
    expect(p.name).toHaveLength(120);
  });
  it('upgrades a version 1 plan to one floor whose walls follow the rooms', () => {
    const p = readPlan({ v: 1, name: 'Old', rooms: [{ id: 'a', type: 'kitchen', label: 'K', x: 0, y: 0, w: 10, h: 8 }], walls: [{ id: 'w1', x1: 0, y1: -0.375, x2: 10, y2: -0.375, t: 0.75 }] });
    expect(p.v).toBe(2);
    expect(p.floors).toHaveLength(1);
    expect(p.floors[0]).toMatchObject({ autoWalls: true, items: [], marks: [] });
    expect(p.floors[0]!.walls[0]!.fromRoom).toBe(true);
  });
  it('drops items of unknown kinds and colours that are not plain hex', () => {
    const p = readPlan({ v: 2, floors: [{ items: [
      { kind: 'sofa3', x: 1, y: 1, w: 7, d: 3, rot: 450, colour: 'red;background:url(x)' },
      { kind: 'teleporter', x: 0, y: 0, w: 1, d: 1 },
    ], marks: [{ kind: 'clock', x: 1, y: 1 }, { kind: 'ufo', x: 0, y: 0 }] }] });
    expect(p.floors[0]!.items).toEqual([{ id: 'i1', kind: 'sofa3', x: 1, y: 1, w: 7, d: 3, rot: 90 }]);
    expect(p.floors[0]!.marks).toHaveLength(1);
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
    walls: [], furn: [{ k: 'sofa3', x: 15, y: 9, w: 7, h: 3, rot: 0, label: 'Sofa 3-seater' }, { k: 'zz', x: 0, y: 0, w: 1, h: 1 }],
    marks: [{ id: 'x', k: 'clock', x: 20, y: 0 }],
    dims: [{ x1: 0, y1: 0, x2: 10, y2: 0, off: 2 }], texts: [{ x: 1, y: 1, t: 'Shoe rack outside', s: 0.8 }],
    lines: [{ x1: 0, y1: 0, x2: 5, y2: 0, kind: 'water' }],
  };
  it('brings in rooms with their inside sizes, furniture and markers, and builds walls round the rooms', () => {
    const { plan, notes } = importPrototype(proto);
    const f = plan.floors[0]!;
    expect(f.rooms.map((r) => [r.label, r.w, r.h])).toEqual([['Kitchen', 10, 8], ['Living room', 14, 12]]);
    expect(checkPlan(f)).toEqual([]);
    expect(f.autoWalls).toBe(true);
    expect(roomSizes(f.rooms[0]!, f.walls).walls.e).toBe(0.375);
    expect(f.items).toEqual([{ id: 'i1', kind: 'sofa3', x: 15, y: 9, w: 7, d: 3, rot: 0 }]);
    expect(f.marks).toEqual([{ id: 'm1', kind: 'clock', x: 20, y: 0 }]);
    expect(notes.join(' | ')).toMatch(/1 curved or round room was left out.*1 furniture items of an unknown kind.*Walls were built round the rooms/);
    expect(f.dims).toEqual([{ id: 'd1', x1: 0, y1: 0, x2: 10, y2: 0, off: 2 }]);
    expect(f.notes).toEqual([{ id: 'n1', x: 1, y: 1, text: 'Shoe rack outside', size: 0.8 }]);
    expect(f.lines).toEqual([{ id: 'l1', kind: 'water', x1: 0, y1: 0, x2: 5, y2: 0 }]);
  });
  it('keeps the prototype\'s own walls: straight ends made exact, curved walls as they are', () => {
    const { plan, notes } = importPrototype({
      ...proto,
      walls: [
        { id: 'a', x1: 0, y1: -0.375, x2: 10, y2: -0.375, t: 0.75, type: 'brick9' },
        { id: 'b', x1: 0, y1: 20, x2: 5, y2: 20, t: 0.375, e1: 0, e2: 0.1875 },
        { id: 'c', x1: 0, y1: 30, x2: 5, y2: 30, t: 0.375, bulge: 1 },
      ],
    });
    const f = plan.floors[0]!;
    expect(f.autoWalls).toBe(false);
    expect(f.walls).toEqual([
      { id: 'w1', x1: -0.375, y1: -0.375, x2: 10.375, y2: -0.375, t: 0.75, type: 'brick9' },
      { id: 'w2', x1: 0, y1: 20, x2: 5.1875, y2: 20, t: 0.375 },
      { id: 'w3', x1: 0, y1: 30, x2: 5, y2: 30, t: 0.375, bulge: 1 },
    ]);
    expect(notes.join(' | ')).toMatch(/1 curved wall brought in/);
  });
  it('asks for a re-save when rooms still use the old centre-line sizes', () => {
    expect(() => importPrototype({ ...proto, inner: undefined })).toThrow(/inside sizes/);
  });
});
