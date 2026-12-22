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
  /** Wall type key from the library (brick9, aac6, rcc…). */
  type?: string;
  /** Built from the room outlines rather than drawn by hand. */
  fromRoom?: true;
  /**
   * For a curved wall: how far the middle of the arc stands off the straight
   * line between the ends (the sagitta), in feet. Positive bows to the left
   * going from end 1 to end 2 on the screen. 0 or missing is straight.
   */
  bulge?: number;
}

/** A dimension line between two points, drawn `off` feet to the left of 1→2. */
export interface Dim {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  off: number;
}

/** A text note on the plan. Size is the letter height in feet. */
export interface Note {
  id: string;
  x: number;
  y: number;
  text: string;
  size: number;
}

export type LineKind = 'elec' | 'water' | 'hot' | 'drain' | 'gas' | 'data';

/** A service run: electrical conduit, water, drain, gas or data. */
export interface Line {
  id: string;
  kind: LineKind;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * A piece of furniture, a fitting, or a door or window, from the library.
 * Rotation is in degrees clockwise. At 0 the item's back is towards the top of the
 * drawing and its front (where you sit, or where a door swings) towards the bottom.
 */
export interface Item {
  id: string;
  kind: string;
  x: number;
  y: number;
  w: number;
  d: number;
  rot: number;
  label?: string;
  colour?: string;
  /** Mirrored left to right (a door hinged on the other side). */
  flip?: true;
}

/** A Vastu marker: a point such as the main door, a clock or the Devghar. */
export interface Marker {
  id: string;
  kind: string;
  x: number;
  y: number;
}

export interface Floor {
  id: string;
  name: string;
  /** Floor to floor height in feet. */
  height: number;
  rooms: Room[];
  walls: Wall[];
  items: Item[];
  marks: Marker[];
  dims: Dim[];
  notes: Note[];
  lines: Line[];
  /**
   * When on, the walls built from rooms are rebuilt whenever a room changes.
   * Editing one of those walls by hand turns it off, so the edit is kept.
   */
  autoWalls: boolean;
}

export type Units = 'ft' | 'm';

/** Version 1 plans had a single floor. They are upgraded when read. */
export interface PlanDocV1 {
  v: 1;
  name: string;
  units: Units;
  north: number;
  wallT: number;
  rooms: Room[];
  walls: Wall[];
}

export interface PlanDoc {
  v: 2;
  name: string;
  /** The flat or house number, such as "D 1301", for the comparison and numerology. */
  flatNo?: string;
  units: Units;
  /** Degrees clockwise from the top of the drawing to true north. */
  north: number;
  /** Default outer wall thickness in feet (0.75 = 9 inch brick). */
  wallT: number;
  floors: Floor[];
}
