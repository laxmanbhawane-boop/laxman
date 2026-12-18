import type { Pt, Units } from './types';
import { parseLength } from './units';

/**
 * Read a typed point, as on a CAD command line.
 *  - `@len<ang`  polar from `base`; the angle is in degrees, 0 to the right, 90 up
 *  - `@dx,dy`    relative to `base`, y up
 *  - `x,y`       absolute plan coordinates (y down, as the cursor readout shows)
 *  - `len`       that far from `base` towards `toward` (direct distance entry)
 * Returns null when the text cannot be read or needs a base that is missing.
 */
export function parsePoint(input: string, base: Pt | null, toward: Pt | null = null, units: Units = 'ft'): Pt | null {
  const s0 = input.trim();
  const rel = s0.startsWith('@');
  const s = rel ? s0.slice(1) : s0;

  const polar = s.match(/^(.+?)\s*<\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (polar) {
    const len = parseLength(polar[1] ?? '', units);
    const a = (Number(polar[2]) * Math.PI) / 180;
    if (Number.isNaN(len) || !base) return null;
    return { x: base.x + Math.cos(a) * len, y: base.y - Math.sin(a) * len };
  }

  const parts = s.split(/\s*[,;]\s*/);
  if (parts.length === 2) {
    const X = parseLength(parts[0] ?? '', units);
    const Y = parseLength(parts[1] ?? '', units);
    if (Number.isNaN(X) || Number.isNaN(Y)) return null;
    if (rel) return base ? { x: base.x + X, y: base.y - Y } : null;
    return { x: X, y: Y };
  }

  const len = parseLength(s, units);
  if (Number.isNaN(len) || !base) return null;
  let ux = 1;
  let uy = 0;
  if (toward) {
    const dx = toward.x - base.x;
    const dy = toward.y - base.y;
    const d = Math.hypot(dx, dy);
    if (d > 1e-9) {
      ux = dx / d;
      uy = dy / d;
    }
  }
  return { x: base.x + ux * len, y: base.y + uy * len };
}

/** Read an inside room size such as 12'6x10', 12'6" × 10' or 3.8m*3m. */
export function parseRoomSize(input: string, units: Units = 'ft'): { w: number; h: number } | null {
  const m = input.trim().match(/^(.+?)\s*[x\u00d7*]\s*(.+)$/i);
  if (!m) return null;
  const w = parseLength(m[1] ?? '', units);
  const h = parseLength(m[2] ?? '', units);
  if (!(w > 0) || !(h > 0)) return null;
  return { w, h };
}
