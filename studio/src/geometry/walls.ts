import type { Floor, Room, Wall } from './types';
import { exact } from './units';
import { arcOf } from './arcs';

/** Rooms closer than this (in feet) are open to each other: no wall between them. */
export const OPEN_GAP = 0.01;
/** A gap up to this wide between two rooms is filled with one partition wall. */
export const MAX_PARTITION = 1.0;

const EPS = 1e-6;

export type Side = 'n' | 's' | 'w' | 'e';
const SIDES: Side[] = ['n', 's', 'w', 'e'];

interface SideGeom {
  /** True for the north and south sides, whose walls run left to right. */
  hz: boolean;
  /** The room edge: y for n/s, x for w/e. */
  edge: number;
  /** -1 when outside is towards smaller coordinates (n, w), +1 otherwise. */
  out: -1 | 1;
  a0: number;
  a1: number;
}

export function sideGeom(r: Room, side: Side): SideGeom {
  const hz = side === 'n' || side === 's';
  const edge = side === 'n' ? r.y : side === 's' ? r.y + r.h : side === 'w' ? r.x : r.x + r.w;
  const out = side === 'n' || side === 'w' ? -1 : 1;
  return { hz, edge, out, a0: hz ? r.x : r.y, a1: hz ? r.x + r.w : r.y + r.h };
}

interface Piece {
  hz: boolean;
  /** Centre line: y for horizontal walls, x for vertical walls. */
  line: number;
  t: number;
  a: number;
  b: number;
}

/** What lies across one side of a room, split into runs: open, a partition, or outside. */
function sideRuns(r: Room, side: Side, rooms: Room[], outerT: number): { a: number; b: number; t: number }[] {
  const g = sideGeom(r, side);
  const near: { a: number; b: number; gap: number }[] = [];
  for (const q of rooms) {
    if (q === r) continue;
    const qg = sideGeom(q, opposite(side));
    const gap = (qg.edge - g.edge) * g.out;
    if (gap < -EPS || gap > MAX_PARTITION + EPS) continue;
    const a = Math.max(g.a0, qg.a0);
    const b = Math.min(g.a1, qg.a1);
    if (b - a > OPEN_GAP) near.push({ a, b, gap: Math.max(0, gap) });
  }
  const cuts = new Set<number>([g.a0, g.a1]);
  for (const n of near) {
    cuts.add(n.a);
    cuts.add(n.b);
  }
  const xs = [...cuts].sort((p, q) => p - q);
  const runs: { a: number; b: number; t: number; outer: boolean }[] = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i] as number;
    const b = xs[i + 1] as number;
    if (b - a < EPS) continue;
    const mid = (a + b) / 2;
    let gap = Infinity;
    for (const n of near) if (n.a <= mid && mid <= n.b) gap = Math.min(gap, n.gap);
    // t = 0 means no wall: open to the next room, or a room drawn without walls.
    const t = gap === Infinity ? (r.noWalls ? 0 : (r.wallT ?? outerT)) : gap < OPEN_GAP ? 0 : gap;
    const last = runs[runs.length - 1];
    if (last && Math.abs(last.t - t) < EPS && Math.abs(last.b - a) < EPS && last.outer === (gap === Infinity)) last.b = b;
    else runs.push({ a, b, t, outer: gap === Infinity });
  }
  // A short stretch with no room across, between two partitions, is the top of
  // the partition between those two rooms (a T junction): carry the partition
  // across it rather than putting a piece of outer wall there.
  for (let i = 1; i + 1 < runs.length; i++) {
    const [p, c, n] = [runs[i - 1]!, runs[i]!, runs[i + 1]!];
    if (c.outer && c.b - c.a <= MAX_PARTITION + EPS && !p.outer && !n.outer && p.t > 0 && n.t > 0) {
      c.t = Math.min(p.t, n.t);
      c.outer = false;
    }
  }
  const merged: { a: number; b: number; t: number }[] = [];
  for (const r0 of runs) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.t - r0.t) < EPS && Math.abs(last.b - r0.a) < EPS) last.b = r0.b;
    else merged.push({ a: r0.a, b: r0.b, t: r0.t });
  }
  return merged;
}

function opposite(s: Side): Side {
  return s === 'n' ? 's' : s === 's' ? 'n' : s === 'w' ? 'e' : 'w';
}

/**
 * Build the walls around rooms that are stored by their clear inside size.
 *
 * Each wall's inside face lies exactly on the room edge, so drawing walls never
 * changes a room's inside size. A gap of up to MAX_PARTITION between two rooms
 * becomes one partition exactly as thick as the gap. Rooms that touch are open
 * to each other. North and south walls run on over the corners; east and west
 * walls stop at the room edge, so each corner is filled once.
 */
export function wallsFromRooms(rooms: Room[], outerT: number, newId: () => string): Wall[] {
  const pieces: Piece[] = [];
  for (const r of rooms) {
    const runs = Object.fromEntries(SIDES.map((s) => [s, sideRuns(r, s, rooms, outerT)])) as Record<Side, ReturnType<typeof sideRuns>>;
    // Thickness of the east/west wall at each corner, to run n/s walls over it.
    const cornerT = (side: 'w' | 'e', end: 'n' | 's'): number => {
      const list = runs[side];
      const run = end === 'n' ? list[0] : list[list.length - 1];
      return run ? run.t : 0;
    };
    for (const side of SIDES) {
      const g = sideGeom(r, side);
      for (const run of runs[side]) {
        if (run.t <= 0) continue;
        let a = run.a;
        let b = run.b;
        if (g.hz) {
          const end = side === 'n' ? 'n' : 's';
          if (Math.abs(a - g.a0) < EPS) a -= cornerT('w', end);
          if (Math.abs(b - g.a1) < EPS) b += cornerT('e', end);
        }
        pieces.push({ hz: g.hz, line: exact(g.edge + (g.out * run.t) / 2), t: exact(run.t), a: exact(a), b: exact(b) });
      }
    }
  }
  return trimInside(mergePieces(pieces)).map((p) => {
    const type = wallTypeFor(p.t);
    return {
      id: newId(),
      x1: p.hz ? p.a : p.line,
      y1: p.hz ? p.line : p.a,
      x2: p.hz ? p.b : p.line,
      y2: p.hz ? p.line : p.b,
      t: p.t,
      ...(type ? { type } : {}),
      fromRoom: true as const,
    };
  });
}

/** The usual wall type for a thickness: 9 inch brick outside, 4.5 inch inside. */
export function wallTypeFor(t: number): string | undefined {
  if (Math.abs(t - 0.75) < 1e-6) return 'brick9';
  if (Math.abs(t - 0.375) < 1e-6) return 'brick45';
  if (Math.abs(t - 0.5) < 1e-6) return 'aac6';
  return undefined;
}

/**
 * Where two parallel pieces overlap and the thinner one's band lies inside the
 * thicker one, shorten the thinner one so the shared corner is filled once.
 * This happens at steps in the outline, where an outer wall and a partition
 * both run over the same corner.
 */
function trimInside(pieces: Piece[]): Piece[] {
  const out = pieces.map((p) => ({ ...p }));
  for (const thin of out) {
    for (const thick of out) {
      if (thin === thick || thin.hz !== thick.hz || thin.t > thick.t || thin.b - thin.a < EPS) continue;
      if (thin.t === thick.t && Math.abs(thin.line - thick.line) < EPS) continue; // same wall line: merged already
      const inside = Math.abs(thin.line - thick.line) + thin.t / 2 <= thick.t / 2 + EPS;
      if (!inside || thick.b <= thin.a + EPS || thick.a >= thin.b - EPS) continue;
      if (thick.a <= thin.a + EPS && thick.b >= thin.b - EPS) thin.b = thin.a; // wholly inside: drop
      else if (thick.a <= thin.a + EPS) thin.a = thick.b;
      else if (thick.b >= thin.b - EPS) thin.b = thick.a;
    }
  }
  return out.filter((p) => p.b - p.a > EPS);
}

/** Join pieces on the same line with the same thickness that overlap or touch. */
function mergePieces(pieces: Piece[]): Piece[] {
  const groups = new Map<string, Piece[]>();
  for (const p of pieces) {
    const k = `${p.hz ? 'h' : 'v'}|${p.line}|${p.t}`;
    const g = groups.get(k);
    if (g) g.push(p);
    else groups.set(k, [p]);
  }
  const out: Piece[] = [];
  for (const g of groups.values()) {
    g.sort((p, q) => p.a - q.a);
    let cur: Piece | null = null;
    for (const p of g) {
      if (cur && p.a <= cur.b + EPS) cur.b = Math.max(cur.b, p.b);
      else {
        if (cur) out.push(cur);
        cur = { ...p };
      }
    }
    if (cur) out.push(cur);
  }
  return out.sort((p, q) => Number(q.hz) - Number(p.hz) || p.line - q.line || p.a - q.a);
}

/** The four corners of a straight wall, going round. */
export function wallCorners(w: Wall): [number, number][] {
  const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1;
  const nx = (-(w.y2 - w.y1) / L) * (w.t / 2);
  const ny = ((w.x2 - w.x1) / L) * (w.t / 2);
  return [
    [w.x1 + nx, w.y1 + ny],
    [w.x2 + nx, w.y2 + ny],
    [w.x2 - nx, w.y2 - ny],
    [w.x1 - nx, w.y1 - ny],
  ];
}

export const wallLength = (w: Wall): number => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);

/** Thickness of the wall whose inside face lies on this side of the room (0 if none). */
export function sideThickness(r: Room, side: Side, walls: Wall[]): number {
  const g = sideGeom(r, side);
  let t = 0;
  for (const w of walls) {
    if (arcOf(w)) continue;
    const hz = Math.abs(w.y1 - w.y2) < EPS;
    const vt = Math.abs(w.x1 - w.x2) < EPS;
    if (g.hz ? !hz : !vt) continue;
    const line = g.hz ? w.y1 : w.x1;
    if (Math.abs(line - g.out * (w.t / 2) - g.edge) > 1e-4) continue;
    const lo = g.hz ? Math.min(w.x1, w.x2) : Math.min(w.y1, w.y2);
    const hi = g.hz ? Math.max(w.x1, w.x2) : Math.max(w.y1, w.y2);
    if (hi > g.a0 + EPS && lo < g.a1 - EPS) t = Math.max(t, w.t);
  }
  return t;
}

export interface RoomSizes {
  inside: { w: number; h: number };
  centre: { w: number; h: number };
  outside: { w: number; h: number };
  walls: Record<Side, number>;
}

/** Inside (clear), wall-centre and outside sizes of a room. */
export function roomSizes(r: Room, walls: Wall[]): RoomSizes {
  const t = { n: sideThickness(r, 'n', walls), s: sideThickness(r, 's', walls), w: sideThickness(r, 'w', walls), e: sideThickness(r, 'e', walls) };
  return {
    inside: { w: r.w, h: r.h },
    centre: { w: exact(r.w + (t.w + t.e) / 2), h: exact(r.h + (t.n + t.s) / 2) },
    outside: { w: exact(r.w + t.w + t.e), h: exact(r.h + t.n + t.s) },
    walls: t,
  };
}

export const carpetArea = (r: Room): number => r.w * r.h;

export interface PlanIssue {
  kind: 'intrusion' | 'open-edge' | 'room-overlap' | 'wall-overlap';
  message: string;
  ids: string[];
}

/**
 * Drawing checks: walls cutting into rooms, room edges with no wall and no
 * neighbour, and rooms drawn on top of each other.
 */
export function checkPlan(plan: Pick<Floor, 'rooms' | 'walls'>): PlanIssue[] {
  const issues: PlanIssue[] = [];
  const { rooms, walls } = plan;
  for (const w of walls) {
    if (arcOf(w)) continue;
    const xs = [w.x1, w.x2];
    const ys = [w.y1, w.y2];
    const hz = Math.abs(w.y1 - w.y2) < EPS;
    const box = hz
      ? { x0: Math.min(...xs), x1: Math.max(...xs), y0: w.y1 - w.t / 2, y1: w.y1 + w.t / 2 }
      : { x0: w.x1 - w.t / 2, x1: w.x1 + w.t / 2, y0: Math.min(...ys), y1: Math.max(...ys) };
    if (!hz && Math.abs(w.x1 - w.x2) > EPS) continue; // slanted walls are not checked yet
    for (const r of rooms) {
      const ox = Math.min(box.x1, r.x + r.w) - Math.max(box.x0, r.x);
      const oy = Math.min(box.y1, r.y + r.h) - Math.max(box.y0, r.y);
      if (ox > 1e-4 && oy > 1e-4) issues.push({ kind: 'intrusion', message: `A wall cuts ${(Math.min(ox, oy) * 12).toFixed(2)} in into ${r.label}`, ids: [w.id, r.id] });
    }
  }
  for (const o of overlappingWalls(walls)) {
    issues.push({
      kind: 'wall-overlap',
      message: o.sameLine
        ? `Two walls lie on top of each other for ${(o.overlap * 12).toFixed(1)} in (Join overlapping walls fixes this)`
        : `Two walls overlap side by side for ${(o.overlap * 12).toFixed(1)} in: delete or move one`,
      ids: [o.a.id, o.b.id],
    });
  }
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i] as Room;
      const b = rooms[j] as Room;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1e-4 && oy > 1e-4) issues.push({ kind: 'room-overlap', message: `${a.label} and ${b.label} overlap`, ids: [a.id, b.id] });
    }
  }
  for (const r of rooms) {
    if (r.noWalls) continue;
    for (const side of SIDES) {
      const gap = uncovered(r, side, rooms, walls);
      if (gap > 1e-4) issues.push({ kind: 'open-edge', message: `${r.label}: ${(gap * 12).toFixed(2)} in of the ${side.toUpperCase()} side has no wall`, ids: [r.id] });
    }
  }
  return issues;
}

/** Length of a room side covered neither by a wall face nor by a room it opens into. */
function uncovered(r: Room, side: Side, rooms: Room[], walls: Wall[]): number {
  const g = sideGeom(r, side);
  const cover: [number, number][] = [];
  for (const w of walls) {
    if (arcOf(w)) continue;
    const hz = Math.abs(w.y1 - w.y2) < EPS;
    if (g.hz !== hz) continue;
    const line = g.hz ? w.y1 : w.x1;
    if (Math.abs(line - g.out * (w.t / 2) - g.edge) > 1e-4) continue;
    cover.push(g.hz ? [Math.min(w.x1, w.x2), Math.max(w.x1, w.x2)] : [Math.min(w.y1, w.y2), Math.max(w.y1, w.y2)]);
  }
  for (const q of rooms) {
    if (q === r) continue;
    const qg = sideGeom(q, opposite(side));
    if (Math.abs(qg.edge - g.edge) < OPEN_GAP) cover.push([qg.a0, qg.a1]);
  }
  cover.sort((p, q) => p[0] - q[0]);
  let at = g.a0;
  let missing = 0;
  for (const [a, b] of cover) {
    if (b <= at) continue;
    if (a > at) missing += Math.min(a, g.a1) - at;
    at = Math.max(at, b);
    if (at >= g.a1) break;
  }
  if (at < g.a1) missing += g.a1 - at;
  return Math.max(0, missing);
}

interface Overlap {
  a: Wall;
  b: Wall;
  /** Length, in feet, over which the two run side by side. */
  overlap: number;
  /** Both centre lines are the same line, so the two can be joined into one wall. */
  sameLine: boolean;
}

/**
 * Pairs of straight, parallel walls whose bodies overlap: walls drawn twice, or
 * a hand-drawn wall laid over a room wall. Walls that only meet end to end, or
 * cross at an angle, are fine and not listed.
 */
export function overlappingWalls(walls: Wall[]): Overlap[] {
  const out: Overlap[] = [];
  const straight = walls.filter((w) => !arcOf(w) && Math.hypot(w.x2 - w.x1, w.y2 - w.y1) > 1e-6);
  for (let i = 0; i < straight.length; i++) {
    const a = straight[i] as Wall;
    const L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
    const ux = (a.x2 - a.x1) / L;
    const uy = (a.y2 - a.y1) / L;
    for (let j = i + 1; j < straight.length; j++) {
      const b = straight[j] as Wall;
      const Lb = Math.hypot(b.x2 - b.x1, b.y2 - b.y1);
      const cross = Math.abs(ux * (b.y2 - b.y1) - uy * (b.x2 - b.x1)) / Lb;
      if (cross > 1e-4) continue; // not parallel
      const dist = Math.abs(-uy * (b.x1 - a.x1) + ux * (b.y1 - a.y1));
      if (dist >= (a.t + b.t) / 2 - 1e-4) continue; // side by side but not touching
      const s1 = ux * (b.x1 - a.x1) + uy * (b.y1 - a.y1);
      const s2 = ux * (b.x2 - a.x1) + uy * (b.y2 - a.y1);
      const overlap = Math.min(L, Math.max(s1, s2)) - Math.max(0, Math.min(s1, s2));
      if (overlap > 0.01) out.push({ a, b, overlap, sameLine: dist < 1e-4 });
    }
  }
  return out;
}

/**
 * Join walls that lie on the same centre line and overlap or touch into single
 * walls (the thicker thickness wins). Returns the new list and how many walls
 * were removed. Walls overlapping side by side are left for the user to decide.
 */
export function joinOverlapping(walls: Wall[]): { walls: Wall[]; removed: number } {
  let list = [...walls];
  let removed = 0;
  for (;;) {
    const pair = overlappingWalls(list).find((o) => o.sameLine);
    if (!pair) break;
    const { a, b } = pair;
    const L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
    const ux = (a.x2 - a.x1) / L;
    const uy = (a.y2 - a.y1) / L;
    const sb = [ux * (b.x1 - a.x1) + uy * (b.y1 - a.y1), ux * (b.x2 - a.x1) + uy * (b.y2 - a.y1)];
    // One wholly inside the other and no thicker: just drop it, so the outer
    // wall (and whether it was built from the rooms) stays as it was.
    const bInA = Math.min(...sb) >= -EPS && Math.max(...sb) <= L + EPS && b.t <= a.t + EPS;
    const aInB = Math.min(...sb) <= EPS && Math.max(...sb) >= L - EPS && a.t <= b.t + EPS;
    if (bInA || aInB) {
      const drop = bInA ? b : a;
      list = list.filter((w) => w !== drop);
      removed++;
      continue;
    }
    const s = [0, L, ...sb];
    const lo = Math.min(...s);
    const hi = Math.max(...s);
    const thick = b.t > a.t ? b : a;
    const joined: Wall = {
      ...a,
      x1: exact(a.x1 + ux * lo), y1: exact(a.y1 + uy * lo), x2: exact(a.x1 + ux * hi), y2: exact(a.y1 + uy * hi),
      t: thick.t,
      ...(thick.type ? { type: thick.type } : {}),
    };
    if (!(a.fromRoom && b.fromRoom)) delete joined.fromRoom;
    list = list.filter((w) => w !== b).map((w) => (w === a ? joined : w));
    removed++;
  }
  return { walls: list, removed };
}
