// Plan coordinates are in feet. x grows to the right, y grows downwards (screen
// order), and north points up when `north` is 0.

export interface Pt {
  x: number;
  y: number;
}

export type Dir = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
export type Zone = Dir | 'C';

export type RoomType =
  | 'living' | 'kitchen' | 'master' | 'bed' | 'guest' | 'pooja' | 'toilet' | 'dining'
  | 'study' | 'balcony' | 'store' | 'stairs' | 'utility' | 'passage' | 'parking';

/** A room is stored by its clear inside size. Walls sit outside this rectangle. */
export interface Room {
  id: string;
  type: RoomType;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Outer wall thickness for this room, in feet. Falls back to the plan's. */
  wallT?: number;
  /** An open area with no walls of its own (a balcony without a parapet, say). */
  noWalls?: boolean;
}

/** A straight wall given by its centre line. The ends are exact: no caps are added. */
export interface Wall {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Thickness in feet. */
  t: number;
}

export type Units = 'ft' | 'm';

export interface PlanDoc {
  v: 1;
  name: string;
  units: Units;
  /** Degrees clockwise from the top of the drawing to true north. */
  north: number;
  /** Default outer wall thickness in feet (0.75 = 9 inch brick). */
  wallT: number;
  rooms: Room[];
  walls: Wall[];
}
