import type { Pt, Units } from './types';
import { parsePoint, parseRoomSize } from './points';
import { formatLength, exact, parseLength } from './units';

export type Tool = 'select' | 'room' | 'wall' | 'arc' | 'dim' | 'text' | 'line' | 'measure' | 'trim' | 'extend' | 'erase' | 'place';

/** Tools that take points one after another. */
export const CHAIN_TOOLS: Tool[] = ['room', 'wall', 'arc', 'dim', 'text', 'line', 'measure'];

/** Tools that keep going from the last point until Enter. */
const RUNS: Tool[] = ['wall', 'arc', 'line'];

export interface DraftState {
  tool: Tool;
  /** The run of points being drawn, if any. */
  chain: { start: Pt; last: Pt; n: number } | null;
  ortho: boolean;
}

export type Effect =
  | { k: 'wall'; x1: number; y1: number; x2: number; y2: number }
  | { k: 'room'; x: number; y: number; w: number; h: number }
  | { k: 'arc'; x1: number; y1: number; x2: number; y2: number }
  | { k: 'dim'; x1: number; y1: number; x2: number; y2: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { k: 'text'; x: number; y: number }
  | { k: 'join' }
  | { k: 'check' }
  | { k: 'tool'; tool: Tool }
  | { k: 'undo' }
  | { k: 'redo' }
  | { k: 'fit' }
  | { k: 'snapGrid'; step: number }
  | { k: 'log'; text: string };

export interface Step {
  state: DraftState;
  effects: Effect[];
}

export const initialDraft = (): DraftState => ({ tool: 'select', chain: null, ortho: false });

/** Angle of b from a, CAD style: 0 to the right, 90 up, in hundredths of a degree. */
export const angleOf = (a: Pt, b: Pt): number => {
  let d = (Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI;
  if (d < 0) d += 360;
  return Math.round(d * 100) / 100;
};

/** With ortho on, keep the point level or plumb with `from`, whichever is nearer. */
export function orthoPoint(from: Pt, p: Pt): Pt {
  return Math.abs(p.x - from.x) >= Math.abs(p.y - from.y) ? { x: p.x, y: from.y } : { x: from.x, y: p.y };
}

const COMMANDS: Record<string, Tool> = {
  WALL: 'wall', W: 'wall', ARC: 'arc', A: 'arc', DIM: 'dim', D: 'dim', DIMLINEAR: 'dim', TEXT: 'text', T: 'text', MTEXT: 'text',
  PIPE: 'line', WIRE: 'line', LINE: 'line', L: 'line', ROOM: 'room', REC: 'room', RECTANG: 'room', MEASURE: 'measure', DIST: 'measure', DI: 'measure',
  TRIM: 'trim', TR: 'trim', EXTEND: 'extend', EX: 'extend', ERASE: 'erase', E: 'erase', SELECT: 'select', V: 'select',
};

export const HELP =
  "Tools: WALL, ARC, ROOM, DIM, TEXT, PIPE, MEASURE, TRIM, EXTEND, ERASE, SELECT.  Edit: UNDO, REDO, JOIN (overlapping walls), CHECK.  View: FIT.  Settings: ORTHO, SNAP 1in.\n" +
  "While drawing: 12'6\" goes that far towards the pointer; @12'6\"<90 is polar (0 right, 90 up); @5',-3' is relative (y up); " +
  "10',20' is a plan point. For a room, type its inside size like 12'6x10'. C closes, Enter ends, Esc cancels.";

const fmt = (ft: number, u: Units) => formatLength(ft, u);

/** Start a tool. */
export function setTool(s: DraftState, tool: Tool): Step {
  const prompt = tool === 'text' ? 'Click where the note goes, or type X,Y' : CHAIN_TOOLS.includes(tool) ? 'Click a start point, or type X,Y' : tool === 'select' ? 'Ready' : tool === 'erase' ? 'Click anything to delete it' : 'Click a wall';
  return { state: { ...s, tool, chain: null }, effects: [{ k: 'tool', tool }, { k: 'log', text: prompt }] };
}

/** End the current run of points. */
export function endChain(s: DraftState): Step {
  if (!s.chain) return { state: s, effects: [] };
  const text = s.chain.n ? `Done: ${s.chain.n} piece${s.chain.n > 1 ? 's' : ''}` : 'Cancelled';
  return { state: { ...s, chain: null }, effects: [{ k: 'log', text }] };
}

/** A point given by a click (already snapped) or typed. `typed` points ignore ortho. */
export function addPoint(s: DraftState, p0: Pt, units: Units, typed = false): Step {
  if (!CHAIN_TOOLS.includes(s.tool)) return { state: s, effects: [] };
  const p = { x: exact(p0.x), y: exact(p0.y) };
  const c = s.chain;
  if (!c && s.tool === 'text') {
    return { state: s, effects: [{ k: 'text', x: p.x, y: p.y }, { k: 'log', text: 'Type the note in the panel' }] };
  }
  if (!c) {
    return {
      state: { ...s, chain: { start: p, last: p, n: 0 } },
      effects: [{ k: 'log', text: `${s.tool === 'room' ? 'Corner' : 'Start'} at ${fmt(p.x, units)}, ${fmt(p.y, units)}` }],
    };
  }
  const q = s.ortho && !typed && s.tool !== 'room' ? orthoPoint(c.last, p) : p;
  const L = Math.hypot(q.x - c.last.x, q.y - c.last.y);
  if (s.tool === 'room') {
    const w = Math.abs(q.x - c.start.x);
    const h = Math.abs(q.y - c.start.y);
    if (w < 0.1 || h < 0.1) return { state: s, effects: [{ k: 'log', text: 'A room needs a width and a length' }] };
    return {
      state: { ...s, chain: null },
      effects: [
        { k: 'room', x: Math.min(c.start.x, q.x), y: Math.min(c.start.y, q.y), w: exact(w), h: exact(h) },
        { k: 'log', text: `Room ${fmt(w, units)} × ${fmt(h, units)} inside` },
      ],
    };
  }
  if (L < 0.005) return { state: s, effects: [{ k: 'log', text: 'Same point: give a length or another point' }] };
  if (s.tool === 'measure') {
    return { state: { ...s, chain: null }, effects: [{ k: 'log', text: `Distance ${fmt(L, units)} at ${angleOf(c.last, q)}°` }] };
  }
  const seg = { x1: c.last.x, y1: c.last.y, x2: q.x, y2: q.y };
  if (s.tool === 'dim') {
    return { state: { ...s, chain: null }, effects: [{ k: 'dim', ...seg }, { k: 'log', text: `Dimension ${fmt(L, units)}` }] };
  }
  if (!RUNS.includes(s.tool)) return { state: s, effects: [] };
  const what = s.tool === 'arc' ? 'Curved wall' : s.tool === 'line' ? 'Run' : 'Wall';
  return {
    state: { ...s, chain: { ...c, last: q, n: c.n + 1 } },
    effects: [
      { k: s.tool === 'arc' ? 'arc' : s.tool === 'line' ? 'line' : 'wall', ...seg },
      { k: 'log', text: `${what} ${fmt(L, units)} at ${angleOf(c.last, q)}°` },
    ],
  };
}

/**
 * Text typed on the command line. `cursor` is where the pointer is, for lengths
 * typed along it and to choose which way a room size goes.
 */
export function typeText(s: DraftState, raw: string, cursor: Pt | null, units: Units): Step {
  const text = raw.trim();
  const U = text.toUpperCase();
  if (!text) return endChain(s);
  const echo: Effect = { k: 'log', text: `> ${text}` };
  const out = (st: Step): Step => ({ state: st.state, effects: [echo, ...st.effects] });
  const tool = COMMANDS[U];
  if (tool) return out(setTool(s, tool));
  if (U === 'U' || U === 'UNDO') return out({ state: s, effects: [{ k: 'undo' }] });
  if (U === 'REDO') return out({ state: s, effects: [{ k: 'redo' }] });
  if (U === 'Z' || U === 'ZOOM' || U === 'FIT' || U === 'ZE') return out({ state: s, effects: [{ k: 'fit' }] });
  if (U === 'ORTHO') return out({ state: { ...s, ortho: !s.ortho }, effects: [{ k: 'log', text: `Ortho ${s.ortho ? 'off' : 'on'}` }] });
  if (U === 'JOIN' || U === 'OVERKILL') return out({ state: s, effects: [{ k: 'join' }] });
  if (U === 'CHECK' || U === 'AUDIT') return out({ state: s, effects: [{ k: 'check' }] });
  if (U === 'HELP' || U === '?') return out({ state: s, effects: [{ k: 'log', text: HELP }] });
  if (U.startsWith('SNAP')) {
    const v = text.slice(4).trim();
    if (/^off$/i.test(v)) return out({ state: s, effects: [{ k: 'snapGrid', step: 0 }, { k: 'log', text: 'Grid snap off (object snap stays on)' }] });
    const step = parseLength(v, units);
    if (!(step > 0)) return out({ state: s, effects: [{ k: 'log', text: 'Say SNAP 1mm, SNAP 1in, SNAP 6in or SNAP OFF' }] });
    return out({ state: s, effects: [{ k: 'snapGrid', step }, { k: 'log', text: `Grid snap ${fmt(step, units)}` }] });
  }
  if (U === 'C' || U === 'CLOSE') {
    const c = s.chain;
    if (!c || c.n < 2 || !RUNS.includes(s.tool)) return out({ state: s, effects: [{ k: 'log', text: 'Close needs at least two pieces' }] });
    const st = addPoint(s, c.start, units, true);
    const end = endChain(st.state);
    return out({ state: end.state, effects: [...st.effects, ...end.effects] });
  }
  if (!CHAIN_TOOLS.includes(s.tool)) return out({ state: s, effects: [{ k: 'log', text: 'Unknown command. Type HELP for the list.' }] });
  if (s.tool === 'room' && s.chain) {
    const size = parseRoomSize(text.replace(/^@/, ''), units);
    if (size) {
      const st = s.chain.start;
      const sx = cursor && cursor.x < st.x ? -1 : 1;
      const sy = cursor && cursor.y < st.y ? -1 : 1;
      return out(addPoint(s, { x: st.x + sx * size.w, y: st.y + sy * size.h }, units, true));
    }
  }
  const pt = parsePoint(text, s.chain?.last ?? null, cursor, units);
  if (!pt) {
    return out({ state: s, effects: [{ k: 'log', text: s.chain ? "Could not read that. Try 12'6\", @12'6\"<90 or @5',-3'" : 'Type the start point as X,Y, or click on the plan' }] });
  }
  return out(addPoint(s, pt, units, true));
}
