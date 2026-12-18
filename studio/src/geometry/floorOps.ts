import type { Floor, Item, Room, Wall } from './types';
import { wallsFromRooms, wallTypeFor } from './walls';
import { hostOpening, isOpening } from './items';
import { exact } from './units';

export type Sel = { t: 'room' | 'wall' | 'item' | 'mark' | 'dim' | 'note' | 'line'; id: string };

/** The next free id with this prefix, like w12 after w11. */
export function nextId(prefix: string, taken: { id: string }[]): string {
  let n = 0;
  for (const o of taken) {
    const m = o.id.startsWith(prefix) ? Number(o.id.slice(prefix.length)) : NaN;
    if (Number.isInteger(m) && m > n) n = m;
  }
  return `${prefix}${n + 1}`;
}

/** A maker of fresh ids that do not clash with any already on the floor. */
export function idsFor(prefix: string, taken: { id: string }[]): () => string {
  let next = Number(nextId(prefix, taken).slice(prefix.length));
  return () => `${prefix}${next++}`;
}

/** Put doors and windows back into the walls after the walls changed. */
function reseat(items: Item[], walls: Wall[]): Item[] {
  return items.map((it) => (isOpening(it.kind) ? hostOpening(it, walls, 1).item : it));
}

/**
 * Change the rooms. When walls follow rooms, the room walls are rebuilt (walls
 * drawn by hand stay) and doors and windows are seated in the new walls.
 */
export function withRooms(f: Floor, rooms: Room[], wallT: number): Floor {
  if (!f.autoWalls) return { ...f, rooms };
  const drawn = f.walls.filter((w) => !w.fromRoom);
  const walls = [...drawn, ...wallsFromRooms(rooms, wallT, idsFor('w', drawn))];
  return { ...f, rooms, walls, items: reseat(f.items, walls) };
}

/** Build the room walls again and let them follow the rooms from now on. */
export function rebuildWalls(f: Floor, wallT: number): Floor {
  return withRooms({ ...f, autoWalls: true }, f.rooms, wallT);
}

/**
 * Replace the walls after a hand edit (trim, extend, erase, a new length).
 * If a wall built from the rooms was changed, walls stop following the rooms,
 * so the edit is not undone by the next room change.
 */
export function withWalls(f: Floor, walls: Wall[]): { floor: Floor; detached: boolean } {
  const before = new Map(f.walls.map((w) => [w.id, w]));
  const after = new Set(walls.map((w) => w.id));
  let touched = false;
  for (const w of f.walls) if (w.fromRoom && !after.has(w.id)) touched = true;
  for (const w of walls) {
    const o = before.get(w.id);
    if (w.fromRoom && (!o || o.x1 !== w.x1 || o.y1 !== w.y1 || o.x2 !== w.x2 || o.y2 !== w.y2 || o.t !== w.t || o.type !== w.type || o.bulge !== w.bulge)) touched = true;
  }
  const detached = touched && f.autoWalls;
  return { floor: { ...f, walls, autoWalls: f.autoWalls && !touched, items: reseat(f.items, walls) }, detached };
}

/** A new wall drawn by hand. `bulge` makes it curved (see Wall.bulge). */
export function addWall(f: Floor, seg: { x1: number; y1: number; x2: number; y2: number }, t: number, type?: string, bulge = 0): Floor {
  const ty = type ?? wallTypeFor(t);
  const w: Wall = {
    id: nextId('w', f.walls), x1: exact(seg.x1), y1: exact(seg.y1), x2: exact(seg.x2), y2: exact(seg.y2), t,
    ...(ty ? { type: ty } : {}),
    ...(Math.abs(bulge) >= 0.02 ? { bulge: exact(bulge) } : {}),
  };
  return { ...f, walls: [...f.walls, w] };
}

/** Remove whatever is selected. */
export function removeSel(f: Floor, sel: Sel, wallT: number): { floor: Floor; detached: boolean } {
  switch (sel.t) {
    case 'room':
      return { floor: withRooms(f, f.rooms.filter((r) => r.id !== sel.id), wallT), detached: false };
    case 'wall':
      return withWalls(f, f.walls.filter((w) => w.id !== sel.id));
    case 'item':
      return { floor: { ...f, items: f.items.filter((i) => i.id !== sel.id) }, detached: false };
    case 'mark':
      return { floor: { ...f, marks: f.marks.filter((m) => m.id !== sel.id) }, detached: false };
    case 'dim':
      return { floor: { ...f, dims: f.dims.filter((d) => d.id !== sel.id) }, detached: false };
    case 'note':
      return { floor: { ...f, notes: f.notes.filter((n) => n.id !== sel.id) }, detached: false };
    case 'line':
      return { floor: { ...f, lines: f.lines.filter((l) => l.id !== sel.id) }, detached: false };
  }
}

/** Set a straight wall's length by moving its second end along the wall. */
export function setWallLength(w: Wall, len: number): Wall {
  const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1;
  return { ...w, x2: exact(w.x1 + ((w.x2 - w.x1) / L) * len), y2: exact(w.y1 + ((w.y2 - w.y1) / L) * len) };
}

/** Place or move an item; doors and windows snap into the nearest wall. */
export function placeItem(f: Floor, it: Item): Item {
  return isOpening(it.kind) ? hostOpening(it, f.walls, 1.5).item : it;
}
