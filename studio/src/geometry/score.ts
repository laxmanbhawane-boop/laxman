import type { PlanDoc } from './types';
import { judgeRoom, type Verdict } from './vastu';
import { judgeItem, judgeMarker } from './items';

export interface VastuScore {
  /** Out of 100: Good counts fully, Acceptable half, Avoid nothing. */
  score: number;
  good: number;
  ok: number;
  avoid: number;
  /** Rooms marked Avoid, which usually need construction to change. */
  avoidRooms: string[];
}

const WEIGHT: Record<Verdict, number> = { good: 1, ok: 0.5, avoid: 0 };

/**
 * A simple Vastu score over every floor: rooms count double, because moving a
 * room needs construction while furniture and markers can be moved.
 */
export function vastuScore(plan: PlanDoc): VastuScore {
  let got = 0;
  let max = 0;
  const n = { good: 0, ok: 0, avoid: 0 };
  const avoidRooms: string[] = [];
  for (const f of plan.floors) {
    const ctx = { rooms: f.rooms, north: plan.north };
    for (const r of f.rooms) {
      const v = judgeRoom(ctx, r);
      if (!v) continue;
      got += 2 * WEIGHT[v.verdict];
      max += 2;
      n[v.verdict]++;
      if (v.verdict === 'avoid') avoidRooms.push(r.label);
    }
    for (const v of [...f.items.map((i) => judgeItem(ctx, i)), ...f.marks.map((m) => judgeMarker(ctx, m))]) {
      if (!v) continue;
      got += WEIGHT[v.verdict];
      max += 1;
      n[v.verdict]++;
    }
  }
  return { score: max ? Math.round((100 * got) / max) : 0, ...n, avoidRooms };
}

/** Clear inside floor area of every room on every floor, in square feet. */
export const carpetTotal = (plan: PlanDoc): number => plan.floors.reduce((s, f) => s + f.rooms.reduce((a, r) => a + r.w * r.h, 0), 0);
