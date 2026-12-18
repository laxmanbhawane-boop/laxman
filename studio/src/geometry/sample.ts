import type { PlanDoc, Room, RoomType } from './types';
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
  return { v: 1, name: 'Flat H903 (sketch)', units: 'ft', north: 0, wallT: OUTER, rooms, walls: wallsFromRooms(rooms, OUTER, idMaker('w')) };
}
