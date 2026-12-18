import type { PlanDoc, Room, RoomType, Wall } from './types';
import { ROOM_RULES } from './vastu';
import { wallsFromRooms } from './walls';
import { idMaker } from './sample';

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown, max = 120): string => (typeof v === 'string' ? v.slice(0, max) : '');
const isType = (v: unknown): v is RoomType => typeof v === 'string' && v in ROOM_RULES;

export class PlanError extends Error {}

/**
 * Check a plan read from storage or a file, and return a clean copy.
 * Throws PlanError with a plain message when it cannot be used.
 */
export function readPlan(input: unknown): PlanDoc {
  if (!input || typeof input !== 'object') throw new PlanError('This is not a plan file');
  const o = input as Record<string, unknown>;
  if (o.v !== 1) throw new PlanError('This plan was saved by a newer or older version of the app');
  if (!Array.isArray(o.rooms) || !Array.isArray(o.walls)) throw new PlanError('The plan has no room or wall list');
  const rooms: Room[] = o.rooms.map((r, i) => {
    const q = r as Record<string, unknown>;
    if (!num(q.x) || !num(q.y) || !num(q.w) || !num(q.h) || q.w <= 0 || q.h <= 0) throw new PlanError(`Room ${i + 1} has a bad size or position`);
    return {
      id: str(q.id, 40) || `r${i + 1}`,
      type: isType(q.type) ? q.type : 'passage',
      label: str(q.label) || `Room ${i + 1}`,
      x: q.x, y: q.y, w: q.w, h: q.h,
      ...(num(q.wallT) && q.wallT > 0 && q.wallT <= 3 ? { wallT: q.wallT } : {}),
      ...(q.noWalls === true ? { noWalls: true } : {}),
    };
  });
  const walls: Wall[] = o.walls.map((w, i) => {
    const q = w as Record<string, unknown>;
    if (![q.x1, q.y1, q.x2, q.y2, q.t].every(num) || (q.t as number) <= 0) throw new PlanError(`Wall ${i + 1} is damaged`);
    return { id: str(q.id, 40) || `w${i + 1}`, x1: q.x1 as number, y1: q.y1 as number, x2: q.x2 as number, y2: q.y2 as number, t: q.t as number };
  });
  return {
    v: 1,
    name: str(o.name) || 'Untitled plan',
    units: o.units === 'm' ? 'm' : 'ft',
    north: num(o.north) ? ((o.north % 360) + 360) % 360 : 0,
    wallT: num(o.wallT) && o.wallT > 0 && o.wallT <= 3 ? o.wallT : 0.75,
    rooms,
    walls,
  };
}

export interface ImportReport {
  plan: PlanDoc;
  notes: string[];
}

/**
 * Bring in a plan saved by the first browser prototype (vastu/index.html).
 * Rectangular rooms come across with their inside sizes, and walls are rebuilt
 * round them. Curved rooms, hand-drawn walls, furniture and floors are left out
 * for now and listed in the notes.
 */
export function importPrototype(input: unknown): ImportReport {
  if (!input || typeof input !== 'object') throw new PlanError('This is not a prototype plan file');
  const o = input as Record<string, unknown>;
  if (!Array.isArray(o.rooms)) throw new PlanError('The file has no rooms');
  if (o.inner !== true) throw new PlanError('Open and save this plan once in the prototype, so that its rooms use inside sizes, then import it again');
  const notes: string[] = [];
  let skipped = 0;
  const rooms: Room[] = [];
  for (const r of o.rooms as Record<string, unknown>[]) {
    if (r.shape === 'ellipse' || r.shape === 'round') {
      skipped++;
      continue;
    }
    if (!num(r.x) || !num(r.y) || !num(r.w) || !num(r.h) || r.w <= 0 || r.h <= 0) continue;
    rooms.push({
      id: `r${rooms.length + 1}`,
      type: isType(r.type) ? r.type : 'passage',
      label: str(r.label) || `Room ${rooms.length + 1}`,
      x: r.x, y: r.y, w: r.w, h: r.h,
      ...(r.nowall === true ? { noWalls: true } : {}),
      ...(num(r.wt) && r.wt > 0 ? { wallT: r.wt } : {}),
    });
  }
  if (!rooms.length) throw new PlanError('No rectangular rooms were found in the file');
  if (skipped) notes.push(`${skipped} curved or round room${skipped > 1 ? 's were' : ' was'} left out`);
  for (const [k, what] of [['furn', 'furniture'], ['marks', 'Vastu markers'], ['lines', 'service lines'], ['dims', 'dimensions'], ['texts', 'notes']] as const) {
    const a = o[k];
    if (Array.isArray(a) && a.length) notes.push(`${a.length} ${what} not brought in yet`);
  }
  if (Array.isArray(o.walls) && o.walls.length) notes.push('Walls were rebuilt from the rooms; hand-drawn walls and openings come in a later phase');
  if (Array.isArray(o.levels) && o.levels.length > 1) notes.push('Only the floor that was open is brought in');
  const wallT = num(o.wt) && o.wt > 0 && o.wt <= 3 ? o.wt : 0.75;
  const plan: PlanDoc = {
    v: 1,
    name: str(o.name) || 'Imported plan',
    units: o.units === 'm' ? 'm' : 'ft',
    north: num(o.north) ? o.north : 0,
    wallT,
    rooms,
    walls: wallsFromRooms(rooms, wallT, idMaker('w')),
  };
  return { plan, notes };
}

export function blankPlan(name = 'New plan'): PlanDoc {
  return { v: 1, name, units: 'ft', north: 0, wallT: 0.75, rooms: [], walls: [] };
}
