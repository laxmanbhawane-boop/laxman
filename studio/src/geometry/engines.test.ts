import { describe, expect, it } from 'vitest';
import {
  addPoint, dirOf, endChain, hostOpening, initialDraft, isOpening, judgeItem, judgeMarker, samplePlan, setTool, snapPoint,
  typeText, type DraftState, type Effect, type Item, type Wall,
} from './index';
import { FURNITURE, MARKERS, WALL_TYPES } from '../library';

const floor = () => samplePlan().floors[0]!;
const ctx = () => ({ ...floor(), north: 0 });
const item = (kind: string, x: number, y: number, rot = 0): Item => ({ id: 'x', kind, x, y, w: FURNITURE[kind]!.w, d: FURNITURE[kind]!.d, rot });
const by = (label: string) => floor().rooms.find((r) => r.label === label)!;

describe('library', () => {
  it('has the prototype catalogue', () => {
    expect(Object.keys(FURNITURE)).toHaveLength(75);
    expect(Object.keys(MARKERS)).toHaveLength(14);
    expect(Object.keys(WALL_TYPES)).toHaveLength(9);
    expect(FURNITURE.dbed).toMatchObject({ label: 'Double bed', w: 5, d: 6.5, draw: 'bed' });
  });
});

describe('furniture and marker Vastu', () => {
  it('reads directions from a bearing and the north setting', () => {
    expect(dirOf(0)).toBe('N');
    expect(dirOf(135)).toBe('SE');
    expect(dirOf(0, 90)).toBe('W');
  });

  it('a double bed in the south-west of the master bedroom, head to the south, is good', () => {
    const m = by('Master bedroom');
    const v = judgeItem(ctx(), item('dbed', m.x + 3, m.y + m.h - 3.5, 180))!;
    expect(v.verdict).toBe('good');
    expect(v.where).toBe('South-West part of Master bedroom, head towards South');
  });

  it('the same bed with the head to the north is to be avoided', () => {
    const m = by('Master bedroom');
    expect(judgeItem(ctx(), item('dbed', m.x + 3, m.y + m.h - 3.5, 0))!.verdict).toBe('avoid');
  });

  it('a sofa takes the way you sit into account (front of the sofa)', () => {
    const l = by('Living room');
    // In the west part of the room, back to the west wall: you sit facing east.
    const v = judgeItem(ctx(), item('sofa3', l.x + 1.5, l.y + l.h / 2, 270))!;
    expect(v.where).toContain('you face East');
    expect(v.verdict).toBe('good');
  });

  it('items with no rule get no verdict', () => expect(judgeItem(ctx(), item('ctable', 5, 5))).toBeNull());

  it('a clock on the south wall of the living room is to be avoided', () => {
    const l = by('Living room');
    const v = judgeMarker(ctx(), { id: 'c', kind: 'clock', x: l.x + l.w / 2, y: l.y + l.h - 0.2 })!;
    expect(v).toMatchObject({ verdict: 'avoid', where: 'South wall of Living room' });
  });

  it('the sample main door marker on the west is acceptable, not ideal', () => {
    const f = floor();
    expect(judgeMarker(ctx(), f.marks[0]!)!.verdict).toBe('ok');
  });
});

describe('doors and windows in walls', () => {
  const wall: Wall = { id: 'w', x1: 0, y1: 0, x2: 10, y2: 0, t: 0.375 };
  it('knows which items are openings', () => {
    expect(isOpening('door')).toBe(true);
    expect(isOpening('window')).toBe(true);
    expect(isOpening('sofa3')).toBe(false);
  });
  it('snaps onto the wall line, takes the wall depth, and keeps the swing side', () => {
    const r = hostOpening({ id: 'd', kind: 'door', x: 4, y: 0.6, w: 3, d: 0.5, rot: 170 }, [wall]);
    expect(r.host?.id).toBe('w');
    expect(r.item).toMatchObject({ x: 4, y: 0, d: 0.375, rot: 180 });
  });
  it('keeps the opening inside the wall length', () => {
    expect(hostOpening({ id: 'd', kind: 'door', x: 9.8, y: 0, w: 3, d: 0.5, rot: 0 }, [wall]).item.x).toBe(8.5);
  });
  it('turns to run along a vertical wall', () => {
    const v: Wall = { id: 'v', x1: 0, y1: 0, x2: 0, y2: 10, t: 0.75 };
    expect(hostOpening({ id: 'd', kind: 'window', x: 0.3, y: 5, w: 4, d: 0.5, rot: 80 }, [v]).item).toMatchObject({ x: 0, y: 5, rot: 90, d: 0.75 });
  });
  it('leaves it alone far from any wall', () => {
    expect(hostOpening({ id: 'd', kind: 'door', x: 5, y: 5, w: 3, d: 0.5, rot: 0 }, [wall]).host).toBeNull();
  });
});

describe('object snap', () => {
  const f = { rooms: [{ id: 'r', type: 'bed' as const, label: 'R', x: 0, y: 0, w: 10, h: 8 }], walls: [{ id: 'w', x1: -0.375, y1: -0.375, x2: 10.375, y2: -0.375, t: 0.75 }] };
  it('finds a room corner', () => expect(snapPoint({ x: 0.2, y: 0.1 }, f, 0.5)).toEqual({ x: 0, y: 0, kind: 'Corner' }));
  it('finds a wall end', () => expect(snapPoint({ x: 10.3, y: -0.3 }, f, 0.5)).toEqual({ x: 10.375, y: -0.375, kind: 'End' }));
  it('prefers an end over a nearer middle in a close call', () => {
    const g = { rooms: [], walls: [{ id: 'w', x1: 0, y1: 0, x2: 0.4, y2: 0, t: 0.375 }] };
    expect(snapPoint({ x: 0.15, y: 0 }, g, 0.5)!.kind).toBe('End');
  });
  it('falls back to the nearest wall face', () => {
    expect(snapPoint({ x: 3, y: -0.8 }, f, 0.5)).toEqual({ x: 3, y: -0.75, kind: 'Face' });
  });
  it('finds a room edge', () => expect(snapPoint({ x: 3, y: 7.8 }, f, 0.5)).toEqual({ x: 3, y: 8, kind: 'Edge' }));
  it('finds nothing far away', () => expect(snapPoint({ x: 50, y: 50 }, f, 0.5)).toBeNull());
});

describe('drawing commands', () => {
  const walls = (fx: Effect[]) => fx.filter((e): e is Extract<Effect, { k: 'wall' }> => e.k === 'wall');
  const run = (s: DraftState, inputs: string[], cursor = { x: 100, y: 0 }) => {
    const fx: Effect[] = [];
    for (const t of inputs) {
      const r = typeText(s, t, cursor, 'ft');
      s = r.state;
      fx.push(...r.effects);
    }
    return { s, fx };
  };

  it('draws a closed 12\'6" square from typed input', () => {
    const { s, fx } = run(initialDraft(), ['WALL', '0,0', "@12'6\"<0", "@12'6\"<270", "@12'6\"<180", 'C']);
    expect(walls(fx).map((w) => [w.x1, w.y1, w.x2, w.y2])).toEqual([
      [0, 0, 12.5, 0], [12.5, 0, 12.5, 12.5], [12.5, 12.5, 0, 12.5], [0, 12.5, 0, 0],
    ]);
    expect(s.chain).toBeNull();
  });

  it('direct distance goes towards the pointer', () => {
    const { fx } = run(initialDraft(), ['W', '0,0', "12'6"], { x: 0, y: 40 });
    expect(walls(fx)[0]).toMatchObject({ x2: 0, y2: 12.5 });
  });

  it('relative input has y up', () => {
    const { fx } = run(initialDraft(), ['W', '10,10', "@5',3'"]);
    expect(walls(fx)[0]).toMatchObject({ x2: 15, y2: 7 });
  });

  it('a room by its inside size, towards the pointer', () => {
    const { fx } = run(initialDraft(), ['ROOM', '20,20', "12'6x10'"], { x: 0, y: 0 });
    expect(fx.find((e) => e.k === 'room')).toEqual({ k: 'room', x: 7.5, y: 10, w: 12.5, h: 10 });
  });

  it('clicks with ortho on stay level or plumb', () => {
    let s = setTool({ ...initialDraft(), ortho: true }, 'wall').state;
    s = addPoint(s, { x: 0, y: 0 }, 'ft').state;
    const r = addPoint(s, { x: 10, y: 0.7 }, 'ft');
    expect(walls(r.effects)[0]).toMatchObject({ x2: 10, y2: 0 });
  });

  it('measure reports distance and angle', () => {
    const { fx } = run(initialDraft(), ['DI', '0,0', '3,4']);
    expect(fx.some((e) => e.k === 'log' && e.text === 'Distance 5′ at 306.87°')).toBe(true);
  });

  it('Enter ends a run and says how many pieces', () => {
    let s = run(initialDraft(), ['W', '0,0', "@5<0", "@5<90"]).s;
    const r = endChain(s);
    s = r.state;
    expect(s.chain).toBeNull();
    expect(r.effects).toEqual([{ k: 'log', text: 'Done: 2 pieces' }]);
  });

  it('commands and settings', () => {
    const { s, fx } = run(initialDraft(), ['TR', 'ORTHO', 'SNAP 1in', 'U', 'FIT', 'BOGUS']);
    expect(s).toMatchObject({ tool: 'trim', ortho: true });
    expect(fx).toContainEqual({ k: 'snapGrid', step: 1 / 12 });
    expect(fx).toContainEqual({ k: 'undo' });
    expect(fx).toContainEqual({ k: 'fit' });
    expect(fx).toContainEqual({ k: 'log', text: 'Unknown command. Type HELP for the list.' });
  });

  it('rejects text it cannot read without moving', () => {
    const { s } = run(initialDraft(), ['W', '0,0', 'banana']);
    expect(s.chain).toMatchObject({ last: { x: 0, y: 0 }, n: 0 });
  });
});
