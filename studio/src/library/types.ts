import type { Zone } from '../geometry/types';

/**
 * How a Vastu rule is judged:
 *  - zone: where the item sits in the whole flat
 *  - room: where it sits within its own room
 *  - face / head: the way the item's back faces (you face it at a desk; head end of a bed)
 *  - sit / open: the way its front faces (you sit facing it; doors open towards it)
 */
export type RuleBy = 'zone' | 'room' | 'face' | 'head' | 'sit' | 'open';

export interface FurnitureRule {
  by: RuleBy;
  good: Zone[];
  avoid: Zone[];
}

export interface FurnitureDef {
  group: string;
  label: string;
  /** Default width and depth in feet. */
  w: number;
  d: number;
  /** Which symbol draws it (see symbols.ts). */
  draw: string;
  colour: string;
  rules: FurnitureRule[];
  tip: string;
  /** Height above floor and own height in feet, for 3D. */
  z?: number;
  h?: number;
}

/** A Vastu marker is a point, judged by where it falls: zone of the flat, wall of its room, or part of its room. */
export interface MarkerDef {
  label: string;
  by: 'zone' | 'wall' | 'room';
  good: Zone[];
  avoid: Zone[];
  tip: string;
}

export interface WallTypeDef {
  label: string;
  /** Usual thickness in feet. */
  t: number;
  hatch: string;
  colour: string;
  /** How safe it is to cut an opening. */
  cut: 'structural' | 'heavy' | 'light' | 'easy';
  advice: string;
}

export interface LineStyleDef {
  label: string;
  colour: string;
  /** SVG dash pattern in screen pixels, empty for solid. */
  dash: string;
  /** Line width in screen pixels. */
  width: number;
  /** Short tag printed along the run. */
  tag: string;
}
