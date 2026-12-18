import type { Dir, Floor, PlanDoc, Pt, Room, RoomType, Zone } from './types';

export const DIRS: Dir[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export const ZONE_NAME: Record<Zone, string> = {
  N: 'North', NE: 'North-East', E: 'East', SE: 'South-East', S: 'South', SW: 'South-West', W: 'West', NW: 'North-West', C: 'Centre (Brahmasthan)',
};

export interface RoomRule {
  label: string;
  colour: string;
  good: Zone[];
  avoid: Zone[];
  tip: string;
}

/** Common Vastu guidance by room. Traditions differ; this is the widely used set. */
export const ROOM_RULES: Record<RoomType, RoomRule> = {
  living: { label: 'Living room', colour: '#f4c95d', good: ['N', 'NE', 'E'], avoid: ['SW', 'S'], tip: 'North, north-east or east. Keep the north-east part of it light and open.' },
  kitchen: { label: 'Kitchen', colour: '#f08c5a', good: ['SE'], avoid: ['NE', 'SW', 'N', 'C'], tip: 'South-east is best, north-west next. Cook facing east.' },
  master: { label: 'Master bedroom', colour: '#c39bd3', good: ['SW'], avoid: ['NE', 'SE', 'C'], tip: 'South-west is best. Sleep with head towards south or east.' },
  bed: { label: 'Bedroom', colour: '#a9c7e8', good: ['W', 'NW', 'S'], avoid: ['NE', 'SE', 'C'], tip: 'West or north-west suits children and guests. Avoid north-east.' },
  guest: { label: 'Guest room', colour: '#9fd8c9', good: ['NW'], avoid: ['NE', 'C'], tip: 'North-west.' },
  pooja: { label: 'Devghar / pooja room', colour: '#ffd166', good: ['NE'], avoid: ['S', 'SW', 'SE'], tip: 'North-east (Ishanya) is ideal; east or north also fine. Never under stairs or sharing a wall with a toilet.' },
  toilet: { label: 'Toilet / bathroom', colour: '#8fb8c9', good: ['NW', 'W'], avoid: ['NE', 'SW', 'C'], tip: 'North-west or west. Never in the north-east, south-west or centre.' },
  dining: { label: 'Dining', colour: '#e9b384', good: ['W', 'E'], avoid: [], tip: 'West or east, close to the kitchen. Face east or north while eating.' },
  study: { label: 'Study', colour: '#b7d97c', good: ['W', 'NE', 'E', 'N'], avoid: ['SE', 'S'], tip: 'West, east or north-east. Sit facing east or north.' },
  balcony: { label: 'Balcony', colour: '#c8e6c9', good: ['N', 'E', 'NE'], avoid: ['SW', 'S'], tip: 'North, east or north-east for morning light.' },
  store: { label: 'Store room', colour: '#c4a484', good: ['SW', 'W', 'S'], avoid: ['NE', 'C'], tip: 'South-west, south or west. Keep the north-east light.' },
  stairs: { label: 'Staircase', colour: '#bdbdbd', good: ['S', 'SW', 'W'], avoid: ['NE', 'C', 'N'], tip: 'South, south-west or west, climbing clockwise.' },
  utility: { label: 'Utility / wash area', colour: '#b0bec5', good: ['NW', 'SE'], avoid: ['NE'], tip: 'North-west or south-east.' },
  passage: { label: 'Passage / lobby', colour: '#e0d6cc', good: ['N', 'E', 'NE', 'C', 'NW', 'W'], avoid: [], tip: 'Keep passages and the centre open and well lit.' },
  parking: { label: 'Parking / garage', colour: '#cfd8dc', good: ['NW', 'SE'], avoid: ['NE', 'SW'], tip: 'North-west or south-east.' },
};

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The box around all rooms (inside sizes). Null for an empty plan. */
export function planBox(rooms: Room[]): Box | null {
  if (!rooms.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rooms) {
    x0 = Math.min(x0, r.x);
    y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.w);
    y1 = Math.max(y1, r.y + r.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * Which of the 8 directions (or the centre) a point lies in, within a box.
 * The middle third each way is the centre. `north` is degrees clockwise from
 * the top of the drawing to true north.
 */
export function zoneOf(box: Box, p: Pt, north = 0, withCentre = true): Zone {
  const nx = (p.x - box.x - box.w / 2) / (box.w / 2 || 1);
  const ny = (p.y - box.y - box.h / 2) / (box.h / 2 || 1);
  if (withCentre && Math.abs(nx) < 1 / 3 && Math.abs(ny) < 1 / 3) return 'C';
  const bearing = (Math.atan2(nx, -ny) * 180) / Math.PI;
  const i = Math.round(((((bearing - north) % 360) + 720) % 360) / 45) % 8;
  return DIRS[i] as Dir;
}

export type Verdict = 'good' | 'ok' | 'avoid';

export interface RoomVerdict {
  roomId: string;
  zone: Zone;
  verdict: Verdict;
  text: string;
}

export function judgeRoom(plan: Pick<Floor, 'rooms'> & Pick<PlanDoc, 'north'>, room: Room): RoomVerdict | null {
  const box = planBox(plan.rooms);
  if (!box) return null;
  const zone = zoneOf(box, { x: room.x + room.w / 2, y: room.y + room.h / 2 }, plan.north);
  const rule = ROOM_RULES[room.type];
  const verdict: Verdict = rule.good.includes(zone) ? 'good' : rule.avoid.includes(zone) ? 'avoid' : 'ok';
  return { roomId: room.id, zone, verdict, text: `${room.label} is in the ${ZONE_NAME[zone]}. ${rule.tip}` };
}
