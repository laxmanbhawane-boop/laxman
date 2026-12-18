import { FURNITURE, MARKERS } from '../library/catalogue';
import type { Floor, Item, Marker, Pt, Room, Wall, Zone } from './types';
import { DIRS, planBox, ZONE_NAME, zoneOf, type Box, type Verdict } from './vastu';
import { exact } from './units';
import { arcOf } from './arcs';

const inRoom = (r: Room, p: Pt) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** The room a point is in (the last drawn wins where rooms overlap). */
export function roomAt(rooms: Room[], p: Pt): Room | null {
  for (let i = rooms.length - 1; i >= 0; i--) if (inRoom(rooms[i] as Room, p)) return rooms[i] as Room;
  return null;
}

/** The compass direction of a bearing (degrees clockwise from the top of the drawing). */
export const dirOf = (deg: number, north = 0): Zone => DIRS[Math.round(((((deg - north) % 360) + 720) % 360) / 45) % 8] as Zone;

/** Which wall of a box a point is nearest: the direction that wall faces. */
function wallDir(box: Box, p: Pt, north: number): Zone {
  const d: [number, number][] = [[p.y - box.y, 0], [box.x + box.w - p.x, 90], [box.y + box.h - p.y, 180], [p.x - box.x, 270]];
  d.sort((a, b) => a[0] - b[0]);
  return dirOf((d[0] as [number, number])[1], north);
}

const judge = (good: Zone[], avoid: Zone[], z: Zone): Verdict => (good.includes(z) ? 'good' : avoid.includes(z) ? 'avoid' : 'ok');
const RANK: Record<Verdict, number> = { good: 0, ok: 1, avoid: 2 };

export interface ItemVerdict {
  id: string;
  verdict: Verdict;
  /** Plain words, e.g. "South-West part of Master bedroom, head towards South". */
  where: string;
  tip: string;
}

type Ctx = Pick<Floor, 'rooms'> & { north: number };

/** Vastu verdict for a piece of furniture, or null when the library has no rule for it. */
export function judgeItem(ctx: Ctx, it: Item): ItemVerdict | null {
  const F = FURNITURE[it.kind];
  const flat = planBox(ctx.rooms);
  if (!F || !F.rules.length || !flat) return null;
  const room = roomAt(ctx.rooms, it);
  let verdict: Verdict = 'good';
  const parts: string[] = [];
  for (const r of F.rules) {
    let z: Zone;
    let text: string;
    if (r.by === 'zone') {
      z = zoneOf(flat, it, ctx.north);
      text = `${ZONE_NAME[z]} of the flat`;
    } else if (r.by === 'room') {
      z = zoneOf(room ?? flat, it, ctx.north, false);
      text = `${ZONE_NAME[z]} part of ${room ? room.label : 'the flat'}`;
    } else {
      z = dirOf(it.rot + (r.by === 'sit' || r.by === 'open' ? 180 : 0), ctx.north);
      text = `${{ face: 'you face ', sit: 'you face ', head: 'head towards ', open: 'opens towards ' }[r.by]}${ZONE_NAME[z]}`;
    }
    const j = judge(r.good, r.avoid, z);
    if (RANK[j] > RANK[verdict]) verdict = j;
    parts.push(text);
  }
  return { id: it.id, verdict, where: parts.join(', '), tip: F.tip };
}

/** Vastu verdict for a marker such as the main door or a clock. */
export function judgeMarker(ctx: Ctx, m: Marker): ItemVerdict | null {
  const M = MARKERS[m.kind];
  const flat = planBox(ctx.rooms);
  if (!M || !flat) return null;
  const room = roomAt(ctx.rooms, m);
  let z: Zone;
  let where: string;
  if (M.by === 'zone') {
    z = zoneOf(flat, m, ctx.north);
    where = `${ZONE_NAME[z]} of the flat${room ? `, in ${room.label}` : ''}`;
  } else if (M.by === 'wall') {
    z = wallDir(room ?? flat, m, ctx.north);
    where = `${ZONE_NAME[z]} wall${room ? ` of ${room.label}` : ''}`;
  } else {
    z = zoneOf(room ?? flat, m, ctx.north, false);
    where = `${ZONE_NAME[z]} part of ${room ? room.label : 'the flat'}`;
  }
  return { id: m.id, verdict: judge(M.good, M.avoid, z), where, tip: M.tip };
}

/** Doors, windows and similar openings sit in a wall. */
export const isOpening = (kind: string): boolean => ['door', 'ddoor', 'window', 'slide'].includes(FURNITURE[kind]?.draw ?? '');

/**
 * Put an opening into the nearest straight wall within `tol` feet: centred on the
 * wall line, turned to run along it, as deep as the wall, and kept inside the
 * wall's length. The swing side is kept (the nearer of the two turns is used).
 * Returns the item unchanged, with host null, when no wall is near.
 */
export function hostOpening(it: Item, walls: Wall[], tol = 1.5): { item: Item; host: Wall | null } {
  let best: { w: Wall; t: number; dist: number; L: number } | null = null;
  for (const w of walls) {
    if (arcOf(w)) continue;
    const dx = w.x2 - w.x1;
    const dy = w.y2 - w.y1;
    const L = Math.hypot(dx, dy);
    if (L < 1e-6) continue;
    const t = ((it.x - w.x1) * dx + (it.y - w.y1) * dy) / (L * L);
    if (t < -0.05 || t > 1.05) continue;
    const px = w.x1 + dx * t;
    const py = w.y1 + dy * t;
    const dist = Math.hypot(it.x - px, it.y - py);
    if (dist <= Math.max(tol, w.t) && (!best || dist < best.dist)) best = { w, t, dist, L };
  }
  if (!best) return { item: it, host: null };
  const { w, L } = best;
  const half = Math.min(it.w / 2 / L, 0.5);
  const t = Math.max(half, Math.min(1 - half, best.t));
  const a = (Math.atan2(w.y2 - w.y1, w.x2 - w.x1) * 180) / Math.PI;
  const diff = (x: number) => Math.abs(((x - it.rot + 540) % 360) - 180);
  const rot = ((diff(a) <= diff(a + 180) ? a : a + 180) % 360 + 360) % 360;
  return {
    item: { ...it, x: exact(w.x1 + (w.x2 - w.x1) * t), y: exact(w.y1 + (w.y2 - w.y1) * t), rot: exact(rot), d: w.t },
    host: w,
  };
}
