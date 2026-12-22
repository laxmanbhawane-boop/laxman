import type { Dim, Floor, Item, Line, LineKind, Marker, Note, PlanDoc, Room, RoomType, Wall } from './types';
import { ROOM_RULES } from './vastu';
import { wallsFromRooms } from './walls';
import { emptyFloor, idMaker } from './sample';
import { FURNITURE, MARKERS, WALL_TYPES } from '../library/catalogue';

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown, max = 120): string => (typeof v === 'string' ? v.slice(0, max) : '');
const isType = (v: unknown): v is RoomType => typeof v === 'string' && v in ROOM_RULES;
const HEX = /^#[0-9a-f]{3,8}$/i;
const LIMIT = 5000; // objects of one kind per floor

export class PlanError extends Error {}

type Obj = Record<string, unknown>;
const list = (v: unknown, what: string): Obj[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new PlanError(`The ${what} list is damaged`);
  if (v.length > LIMIT) throw new PlanError(`Too many ${what} on one floor (over ${LIMIT})`);
  return v.map((x) => (x && typeof x === 'object' ? (x as Obj) : {}));
};

function readRoom(q: Obj, i: number): Room {
  if (!num(q.x) || !num(q.y) || !num(q.w) || !num(q.h) || q.w <= 0 || q.h <= 0) throw new PlanError(`Room ${i + 1} has a bad size or position`);
  return {
    id: str(q.id, 40) || `r${i + 1}`,
    type: isType(q.type) ? q.type : 'passage',
    label: str(q.label) || `Room ${i + 1}`,
    x: q.x, y: q.y, w: q.w, h: q.h,
    ...(num(q.wallT) && q.wallT > 0 && q.wallT <= 3 ? { wallT: q.wallT } : {}),
    ...(q.noWalls === true ? { noWalls: true } : {}),
  };
}

function readWall(q: Obj, i: number): Wall {
  if (![q.x1, q.y1, q.x2, q.y2, q.t].every(num) || (q.t as number) <= 0) throw new PlanError(`Wall ${i + 1} is damaged`);
  return {
    id: str(q.id, 40) || `w${i + 1}`,
    x1: q.x1 as number, y1: q.y1 as number, x2: q.x2 as number, y2: q.y2 as number, t: q.t as number,
    ...(typeof q.type === 'string' && q.type in WALL_TYPES ? { type: q.type } : {}),
    ...(q.fromRoom === true ? { fromRoom: true as const } : {}),
    ...(num(q.bulge) && Math.abs(q.bulge) >= 0.02 ? { bulge: q.bulge } : {}),
  };
}

export const LINE_KINDS: LineKind[] = ['elec', 'water', 'hot', 'drain', 'gas', 'data'];

function readDim(q: Obj): Dim | null {
  if (![q.x1, q.y1, q.x2, q.y2].every(num)) return null;
  return { id: str(q.id, 40) || 'd', x1: q.x1 as number, y1: q.y1 as number, x2: q.x2 as number, y2: q.y2 as number, off: num(q.off) ? q.off : 1.5 };
}

function readNote(q: Obj): Note | null {
  const text = str(q.text ?? q.t, 500);
  if (!text || !num(q.x) || !num(q.y)) return null;
  const size = num(q.size) ? q.size : num(q.s) ? q.s : 1;
  return { id: str(q.id, 40) || 'n', x: q.x, y: q.y, text, size: Math.max(0.2, Math.min(10, size)) };
}

function readLine(q: Obj): Line | null {
  if (![q.x1, q.y1, q.x2, q.y2].every(num)) return null;
  const kind = LINE_KINDS.includes(q.kind as LineKind) ? (q.kind as LineKind) : 'elec';
  return { id: str(q.id, 40) || 'l', kind, x1: q.x1 as number, y1: q.y1 as number, x2: q.x2 as number, y2: q.y2 as number };
}

/** Give every object a unique id, keeping the ones that are already unique. */
function uniqueIds<T extends { id: string }>(list: T[], prefix: string): T[] {
  const seen = new Set<string>();
  let n = 0;
  return list.map((o) => {
    let id = o.id;
    while (!id || seen.has(id)) id = `${prefix}${++n}x`;
    seen.add(id);
    return id === o.id ? o : { ...o, id };
  });
}

function readItem(q: Obj, i: number): Item | null {
  if (typeof q.kind !== 'string' || !(q.kind in FURNITURE)) return null; // unknown items are dropped, not fatal
  if (![q.x, q.y, q.w, q.d].every(num) || (q.w as number) <= 0 || (q.d as number) <= 0) throw new PlanError(`Item ${i + 1} is damaged`);
  return {
    id: str(q.id, 40) || `i${i + 1}`,
    kind: q.kind,
    x: q.x as number, y: q.y as number, w: q.w as number, d: q.d as number,
    rot: num(q.rot) ? ((q.rot % 360) + 360) % 360 : 0,
    ...(str(q.label) ? { label: str(q.label) } : {}),
    ...(typeof q.colour === 'string' && HEX.test(q.colour) ? { colour: q.colour } : {}),
    ...(q.flip === true ? { flip: true as const } : {}),
  };
}

function readMarker(q: Obj, i: number): Marker | null {
  if (typeof q.kind !== 'string' || !(q.kind in MARKERS)) return null;
  if (!num(q.x) || !num(q.y)) throw new PlanError(`Marker ${i + 1} is damaged`);
  return { id: str(q.id, 40) || `m${i + 1}`, kind: q.kind, x: q.x, y: q.y };
}

function readFloor(q: Obj, i: number): Floor {
  return {
    id: str(q.id, 40) || `f${i + 1}`,
    name: str(q.name, 60) || `Floor ${i + 1}`,
    height: num(q.height) && q.height >= 6 && q.height <= 30 ? q.height : 10,
    rooms: list(q.rooms, 'rooms').map(readRoom),
    walls: list(q.walls, 'walls').map(readWall),
    items: list(q.items, 'items').map(readItem).filter((x): x is Item => x !== null),
    marks: list(q.marks, 'markers').map(readMarker).filter((x): x is Marker => x !== null),
    dims: uniqueIds(list(q.dims, 'dimensions').map(readDim).filter((x): x is Dim => x !== null), 'd'),
    notes: uniqueIds(list(q.notes, 'notes').map(readNote).filter((x): x is Note => x !== null), 'n'),
    lines: uniqueIds(list(q.lines, 'lines').map(readLine).filter((x): x is Line => x !== null), 'l'),
    autoWalls: q.autoWalls !== false,
  };
}

/**
 * Check a plan read from storage or a file, and return a clean copy in the
 * current format. Version 1 plans (one floor) are upgraded. Throws PlanError
 * with a plain message when the plan cannot be used.
 */
export function readPlan(input: unknown): PlanDoc {
  if (!input || typeof input !== 'object') throw new PlanError('This is not a plan file');
  const o = input as Obj;
  let floors: Floor[];
  if (o.v === 1) {
    if (!Array.isArray(o.rooms) || !Array.isArray(o.walls)) throw new PlanError('The plan has no room or wall list');
    // Version 1 walls were always built from the rooms.
    const f = readFloor({ id: 'f1', name: 'Flat', rooms: o.rooms, walls: o.walls }, 0);
    f.walls = f.walls.map((w) => ({ ...w, fromRoom: true as const }));
    floors = [f];
  } else if (o.v === 2) {
    if (!Array.isArray(o.floors) || !o.floors.length) throw new PlanError('The plan has no floors');
    if (o.floors.length > 50) throw new PlanError('Too many floors');
    floors = list(o.floors, 'floors').map(readFloor);
  } else {
    throw new PlanError('This plan was saved by a newer version of the app. Refresh the page and try again');
  }
  const ids = new Set<string>();
  for (const f of floors) {
    if (ids.has(f.id)) f.id = `${f.id}-${ids.size}`;
    ids.add(f.id);
  }
  return {
    v: 2,
    name: str(o.name) || 'Untitled plan',
    ...(str(o.flatNo, 20).trim() ? { flatNo: str(o.flatNo, 20).trim() } : {}),
    units: o.units === 'm' ? 'm' : 'ft',
    north: num(o.north) ? ((o.north % 360) + 360) % 360 : 0,
    wallT: num(o.wallT) && o.wallT > 0 && o.wallT <= 3 ? o.wallT : 0.75,
    floors,
  };
}

export interface ImportReport {
  plan: PlanDoc;
  notes: string[];
}

/**
 * Bring in a plan saved by the first browser prototype (vastu/index.html).
 * Rectangular rooms keep their inside sizes. Straight walls come across with
 * their exact ends; if the file has no walls, they are built round the rooms.
 * Furniture, doors, windows and Vastu markers come across. Curved rooms and
 * walls, other floors, service lines, dimensions and notes are listed in the notes.
 */
export function importPrototype(input: unknown): ImportReport {
  if (!input || typeof input !== 'object') throw new PlanError('This is not a prototype plan file');
  const o = input as Obj;
  if (!Array.isArray(o.rooms)) throw new PlanError('The file has no rooms');
  if (o.inner !== true) throw new PlanError('Open and save this plan once in the prototype, so that its rooms use inside sizes, then import it again');
  const notes: string[] = [];
  const left = (n: number, what: string) => n && notes.push(`${n} ${what} left out`);
  let curvedRooms = 0;
  const rooms: Room[] = [];
  for (const r of o.rooms as Obj[]) {
    if (r.shape === 'ellipse' || r.shape === 'round') {
      curvedRooms++;
      continue;
    }
    if (!num(r.x) || !num(r.y) || !num(r.w) || !num(r.h) || r.w <= 0 || r.h <= 0) continue;
    rooms.push({
      id: `r${rooms.length + 1}`,
      type: isType(r.type) ? r.type : 'passage',
      label: str(r.label) || `Room ${rooms.length + 1}`,
      x: r.x, y: r.y, w: r.w, h: r.h,
      ...(num(r.wt) && r.wt > 0 ? { wallT: r.wt } : {}),
    });
  }
  if (!rooms.length) throw new PlanError('No rectangular rooms were found in the file');
  left(curvedRooms, curvedRooms > 1 ? 'curved or round rooms were' : 'curved or round room was');

  const wallT = num(o.wt) && o.wt > 0 && o.wt <= 3 ? o.wt : 0.75;
  // Prototype walls carry end extensions (e1, e2; half the thickness when unset).
  // Here the ends are moved out by that much, so the wall is the same.
  const walls: Wall[] = [];
  let curvedWalls = 0;
  const wid = idMaker('w');
  for (const w of Array.isArray(o.walls) ? (o.walls as Obj[]) : []) {
    if (![w.x1, w.y1, w.x2, w.y2, w.t].every(num) || (w.t as number) <= 0) continue;
    if (num(w.bulge) && Math.abs(w.bulge) >= 0.02) {
      // Curved walls run exactly end to end in the prototype too.
      curvedWalls++;
      walls.push({ id: wid(), x1: w.x1 as number, y1: w.y1 as number, x2: w.x2 as number, y2: w.y2 as number, t: w.t as number, bulge: w.bulge,
        ...(typeof w.type === 'string' && w.type in WALL_TYPES ? { type: w.type } : {}) });
      continue;
    }
    const [x1, y1, x2, y2, t] = [w.x1, w.y1, w.x2, w.y2, w.t] as number[];
    const L = Math.hypot(x2! - x1!, y2! - y1!);
    if (L < 1e-6) continue;
    const ux = (x2! - x1!) / L;
    const uy = (y2! - y1!) / L;
    const e1 = num(w.e1) ? w.e1 : t! / 2;
    const e2 = num(w.e2) ? w.e2 : t! / 2;
    const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
    walls.push({
      id: wid(),
      x1: r6(x1! - ux * e1), y1: r6(y1! - uy * e1), x2: r6(x2! + ux * e2), y2: r6(y2! + uy * e2), t: t!,
      ...(typeof w.type === 'string' && w.type in WALL_TYPES ? { type: w.type } : {}),
    });
  }

  const iid = idMaker('i');
  const items: Item[] = [];
  let unknown = 0;
  for (const f of Array.isArray(o.furn) ? (o.furn as Obj[]) : []) {
    const kind = typeof f.k === 'string' && f.k in FURNITURE ? f.k : null;
    if (!kind || ![f.x, f.y, f.w, f.h].every(num)) {
      unknown++;
      continue;
    }
    items.push({
      id: iid(), kind, x: f.x as number, y: f.y as number, w: f.w as number, d: f.h as number,
      rot: num(f.rot) ? ((f.rot % 360) + 360) % 360 : 0,
      ...(str(f.label) && str(f.label) !== FURNITURE[kind]!.label ? { label: str(f.label) } : {}),
      ...(typeof f.c === 'string' && HEX.test(f.c) ? { colour: f.c } : {}),
      ...(f.flip === true ? { flip: true as const } : {}),
    });
  }
  left(unknown, 'furniture items of an unknown kind were');
  const mid = idMaker('m');
  const marks: Marker[] = [];
  for (const m of Array.isArray(o.marks) ? (o.marks as Obj[]) : []) {
    if (typeof m.k === 'string' && m.k in MARKERS && num(m.x) && num(m.y)) marks.push({ id: mid(), kind: m.k, x: m.x, y: m.y });
  }
  const did = idMaker('d');
  const dims = (Array.isArray(o.dims) ? (o.dims as Obj[]) : []).map(readDim).filter((x): x is Dim => x !== null).map((x) => ({ ...x, id: did() }));
  const nid = idMaker('n');
  const texts = (Array.isArray(o.texts) ? (o.texts as Obj[]) : []).map(readNote).filter((x): x is Note => x !== null).map((x) => ({ ...x, id: nid() }));
  const lid = idMaker('l');
  const lines = (Array.isArray(o.lines) ? (o.lines as Obj[]) : []).map(readLine).filter((x): x is Line => x !== null).map((x) => ({ ...x, id: lid() }));
  if (curvedWalls) notes.push(`${curvedWalls} curved wall${curvedWalls > 1 ? 's' : ''} brought in`);
  if (Array.isArray(o.levels) && o.levels.length > 1) notes.push('Only the floor that was open is brought in');

  const auto = walls.length === 0;
  const floor: Floor = {
    ...emptyFloor('f1', 'Flat', num(o.ceil) && o.ceil >= 6 && o.ceil <= 30 ? o.ceil : 10),
    rooms, walls: auto ? wallsFromRooms(rooms, wallT, wid) : walls, items, marks, dims, notes: texts, lines, autoWalls: auto,
  };
  if (auto) notes.push('Walls were built round the rooms');
  const plan: PlanDoc = { v: 2, name: str(o.name) || 'Imported plan', ...(str(o.flat, 20).trim() ? { flatNo: str(o.flat, 20).trim() } : {}), units: o.units === 'm' ? 'm' : 'ft', north: num(o.north) ? ((o.north % 360) + 360) % 360 : 0, wallT, floors: [floor] };
  return { plan, notes };
}

export function blankPlan(name = 'New plan'): PlanDoc {
  return { v: 2, name, units: 'ft', north: 0, wallT: 0.75, floors: [emptyFloor('f1', 'Flat')] };
}
