import type { Floor, PlanDoc, Room, RoomType } from './types';
import { wallsFromRooms } from './walls';

export const PARTITION = 0.375; // 4.5 inch brick
export const OUTER = 0.75; // 9 inch brick

/** A counter-based id maker, so that ids are stable in tests and saved files. */
export function idMaker(prefix: string, start = 1): () => string {
  let n = start;
  return () => `${prefix}${n++}`;
}

/**
 * Sketch of flat H903 (2BHK, main door on the west, living room first).
 * Sizes are approximate until measured on site. Three columns and three rows of
 * rooms, with 4.5 inch partitions between them and 9 inch outer walls.
 */
export function samplePlan(): PlanDoc {
  const cols = [13, 9, 10];
  const rows = [11, 11, 11];
  const at = (sizes: number[], i: number) => sizes.slice(0, i).reduce((s, v) => s + v + PARTITION, 0);
  const grid: [RoomType, string][][] = [
    [['bed', 'Bedroom 2'], ['toilet', 'Common toilet'], ['balcony', 'Balcony']],
    [['living', 'Living room'], ['passage', 'Passage'], ['dining', 'Dining']],
    [['master', 'Master bedroom'], ['toilet', 'Attached bath'], ['kitchen', 'Kitchen']],
  ];
  const id = idMaker('r');
  const rooms: Room[] = [];
  grid.forEach((row, ri) =>
    row.forEach(([type, label], ci) =>
      rooms.push({ id: id(), type, label, x: at(cols, ci), y: at(rows, ri), w: cols[ci] as number, h: rows[ri] as number }),
    ),
  );
  const floor = newFloor('f1', 'Flat', rooms, OUTER);
  // The main door on the west wall of the living room, opening inwards.
  const living = rooms[3] as Room;
  floor.items.push({ id: 'i1', kind: 'mdoor', x: living.x - OUTER / 2, y: living.y + living.h / 2, w: 3.5, d: OUTER, rot: 90 });
  floor.marks.push({ id: 'm1', kind: 'door', x: living.x - OUTER / 2, y: living.y + living.h / 2 });
  return { v: 2, name: 'Flat H903 (sketch)', flatNo: 'H903', units: 'ft', north: 0, wallT: OUTER, floors: [floor] };
}

/** A floor with walls built round its rooms, and walls that follow the rooms. */
export function newFloor(id: string, name: string, rooms: Room[], wallT: number): Floor {
  return { ...emptyFloor(id, name), rooms, walls: wallsFromRooms(rooms, wallT, idMaker('w')) };
}

/** A floor with nothing on it yet. */
export function emptyFloor(id: string, name: string, height = 10): Floor {
  return { id, name, height, rooms: [], walls: [], items: [], marks: [], dims: [], notes: [], lines: [], autoWalls: true };
}
