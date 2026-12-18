import type { Floor, Pt } from './types';
import { arcOf, wallMid } from './arcs';

export type SnapKind = 'End' | 'Corner' | 'Middle' | 'Face' | 'Edge' | 'On wall';
export interface Snap extends Pt {
  kind: SnapKind;
}

/**
 * Object snap: the nearest wall end, room corner or middle within `tol`
 * (ends and corners win close calls), else the nearest point on a wall face,
 * wall centre line or room edge. `tol` is in feet; pass about 12 screen pixels.
 */
export function snapPoint(p: Pt, floor: Pick<Floor, 'rooms' | 'walls'>, tol: number, skipWall?: string): Snap | null {
  let best: Snap | null = null;
  let bd = Infinity;
  const point = (x: number, y: number, kind: SnapKind, bias = 0) => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d <= tol && d - bias < bd) {
      bd = d - bias;
      best = { x, y, kind };
    }
  };
  for (const w of floor.walls) {
    if (w.id === skipWall) continue;
    point(w.x1, w.y1, 'End', tol * 0.25);
    point(w.x2, w.y2, 'End', tol * 0.25);
    const m = wallMid(w);
    point(m.x, m.y, 'Middle');
  }
  for (const r of floor.rooms) {
    for (const [x, y] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]] as const) point(x, y, 'Corner', tol * 0.25);
    for (const [x, y] of [[r.x + r.w / 2, r.y], [r.x + r.w / 2, r.y + r.h], [r.x, r.y + r.h / 2], [r.x + r.w, r.y + r.h / 2]] as const) point(x, y, 'Middle');
  }
  if (best) return best;
  // Nothing to click on: fall back to the nearest line.
  const lineTol = tol * 0.75;
  const line = (ax: number, ay: number, bx: number, by: number, kind: SnapKind) => {
    const dx = bx - ax;
    const dy = by - ay;
    const L2 = dx * dx + dy * dy;
    if (L2 < 1e-12) return;
    const t = ((p.x - ax) * dx + (p.y - ay) * dy) / L2;
    if (t < 0 || t > 1) return;
    const x = ax + dx * t;
    const y = ay + dy * t;
    const d = Math.hypot(x - p.x, y - p.y);
    if (d <= lineTol && d < bd) {
      bd = d;
      best = { x, y, kind };
    }
  };
  for (const w of floor.walls) {
    if (w.id === skipWall) continue;
    const a = arcOf(w);
    if (a) {
      // Nearest point on the arc's centre line, if it lies within the sweep.
      const ang = Math.atan2(p.y - a.cy, p.x - a.cx);
      let u = ((ang - a.a1) * a.dir) % (2 * Math.PI);
      if (u < 0) u += 2 * Math.PI;
      if (u <= a.sweep) {
        const x = a.cx + a.r * Math.cos(ang);
        const y = a.cy + a.r * Math.sin(ang);
        const d = Math.hypot(x - p.x, y - p.y);
        if (d <= lineTol && d < bd) {
          bd = d;
          best = { x, y, kind: 'On wall' };
        }
      }
      continue;
    }
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1;
    const nx = (-(w.y2 - w.y1) / L) * (w.t / 2);
    const ny = ((w.x2 - w.x1) / L) * (w.t / 2);
    line(w.x1 + nx, w.y1 + ny, w.x2 + nx, w.y2 + ny, 'Face');
    line(w.x1 - nx, w.y1 - ny, w.x2 - nx, w.y2 - ny, 'Face');
    line(w.x1, w.y1, w.x2, w.y2, 'On wall');
  }
  for (const r of floor.rooms) {
    line(r.x, r.y, r.x + r.w, r.y, 'Edge');
    line(r.x, r.y + r.h, r.x + r.w, r.y + r.h, 'Edge');
    line(r.x, r.y, r.x, r.y + r.h, 'Edge');
    line(r.x + r.w, r.y, r.x + r.w, r.y + r.h, 'Edge');
  }
  return best;
}
