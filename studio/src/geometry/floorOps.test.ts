import { describe, expect, it } from 'vitest';
import { addWall, checkPlan, nextId, placeItem, rebuildWalls, removeSel, roomSizes, samplePlan, setWallLength, trimWall, withRooms, withWalls } from './index';

const f0 = () => samplePlan().floors[0]!;

describe('floor edits', () => {
  it('finds the next free id', () => {
    expect(nextId('w', [{ id: 'w3' }, { id: 'w11' }, { id: 'x99' }])).toBe('w12');
    expect(nextId('i', [])).toBe('i1');
  });

  it('rebuilds room walls when a room grows, keeps hand-drawn walls, and reseats the main door', () => {
    let f = addWall(f0(), { x1: 2, y1: 2, x2: 6, y2: 2 }, 0.375);
    const drawn = f.walls.at(-1)!;
    const rooms = f.rooms.map((r) => (r.label === 'Living room' ? { ...r, y: r.y - 0.5, h: r.h + 0.5 } : r));
    f = withRooms(f, rooms, 0.75);
    expect(f.walls).toContainEqual(drawn);
    const door = f.items[0]!;
    const living = f.rooms[3]!;
    expect(door.x).toBe(living.x - 0.375);
    expect(roomSizes(living, f.walls).inside).toEqual({ w: 13, h: 11.5 });
  });

  it('a hand edit to a room wall stops walls following rooms, so the edit is kept', () => {
    const f = f0();
    const inner = f.walls.find((w) => w.fromRoom && w.t === 0.375 && w.x1 === w.x2)!;
    const r = trimWall(f.walls, inner.id, { x: inner.x1, y: (inner.y1 + inner.y2) / 2 }, () => 'n1');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const { floor, detached } = withWalls(f, r.walls);
    expect(detached).toBe(true);
    expect(floor.autoWalls).toBe(false);
    // Moving a room now leaves the walls alone.
    const moved = withRooms(floor, floor.rooms.map((q, i) => (i === 0 ? { ...q, x: q.x + 1 } : q)), 0.75);
    expect(moved.walls).toEqual(floor.walls);
    // Rebuilding brings walls back round the rooms.
    expect(checkPlan(rebuildWalls(floor, 0.75))).toEqual([]);
  });

  it('a new hand-drawn wall does not stop walls following rooms', () => {
    const f = addWall(f0(), { x1: 0, y1: 50, x2: 10, y2: 50 }, 0.375);
    expect(withWalls(f, f.walls).detached).toBe(false);
    expect(f.walls.at(-1)).toMatchObject({ type: 'brick45' });
    expect(f.walls.at(-1)!.fromRoom).toBeUndefined();
  });

  it('removes things by selection', () => {
    const f = f0();
    expect(removeSel(f, { t: 'item', id: 'i1' }, 0.75).floor.items).toHaveLength(0);
    expect(removeSel(f, { t: 'mark', id: 'm1' }, 0.75).floor.marks).toHaveLength(0);
    const noRoom = removeSel(f, { t: 'room', id: 'r1' }, 0.75).floor;
    expect(noRoom.rooms).toHaveLength(8);
    expect(checkPlan(noRoom)).toEqual([]);
  });

  it('leaves a clean drawing whichever room is deleted (corners filled once)', () => {
    const f = f0();
    for (const r of f.rooms) {
      const g = removeSel(f, { t: 'room', id: r.id }, 0.75).floor;
      expect(checkPlan(g), `after deleting ${r.label}`).toEqual([]);
    }
  });

  it('sets a wall length along the wall', () => {
    expect(setWallLength({ id: 'w', x1: 0, y1: 0, x2: 3, y2: 4, t: 0.375 }, 10)).toMatchObject({ x2: 6, y2: 8 });
  });

  it('places a window into the nearest wall', () => {
    const f = f0();
    const top = f.walls.find((w) => w.fromRoom && w.t === 0.75 && w.y1 === w.y2 && w.y1 < 0)!;
    const win = placeItem(f, { id: 'x', kind: 'window', x: 5, y: -1, w: 4, d: 0.5, rot: 0 });
    expect(win).toMatchObject({ x: 5, y: top.y1, d: 0.75 });
  });
});
