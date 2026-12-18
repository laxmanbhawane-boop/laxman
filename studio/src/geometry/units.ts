import type { Units } from './types';

export const MM_PER_FT = 304.8;

const NUM = String.raw`(\d+(?:\.\d+)?)`;
const FEET = String.raw`(?:'|ft|feet|foot|\u2032)`;
const INCH = String.raw`(?:"|in|inch|inches|\u2033)`;

const FRACTIONS: Record<string, number> = {
  '\u215b': 0.125, '\u00bc': 0.25, '\u215c': 0.375, '\u00bd': 0.5, '\u215d': 0.625, '\u00be': 0.75, '\u215e': 0.875,
};

const FT_IN = new RegExp(String.raw`^${NUM}\s*${FEET}\s*(?:-?\s*${NUM}\s*${INCH}?)?$`);
const IN_ONLY = new RegExp(String.raw`^${NUM}\s*${INCH}$`);
const METRIC = new RegExp(String.raw`^${NUM}\s*(mm|cm|m)$`);

/**
 * Read a length the way people type it and return feet.
 * Accepts 12'6", 12'6½", 12' 6, 12ft 6in, 6", 1200mm, 45cm, 3.5m, and a bare number
 * in the plan's units. A leading minus is allowed. Returns NaN when unreadable.
 */
export function parseLength(input: string, units: Units = 'ft'): number {
  let s = String(input)
    .trim()
    .toLowerCase()
    .replace(/(\d*)\s*([\u00bc\u00bd\u00be\u215b-\u215e])/g, (_, d: string, f: string) => String((d ? Number(d) : 0) + (FRACTIONS[f] ?? 0)));
  if (!s) return NaN;
  let sign = 1;
  if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1).trim();
  }
  let m = s.match(FT_IN);
  if (m) return sign * (Number(m[1]) + (m[2] ? Number(m[2]) / 12 : 0));
  m = s.match(IN_ONLY);
  if (m) return (sign * Number(m[1])) / 12;
  m = s.match(METRIC);
  if (m) {
    const v = Number(m[1]);
    const mm = m[2] === 'mm' ? v : m[2] === 'cm' ? v * 10 : v * 1000;
    return (sign * mm) / MM_PER_FT;
  }
  if (!/^\d+(?:\.\d+)?$/.test(s)) return NaN;
  const v = Number(s);
  return sign * (units === 'm' ? (v * 1000) / MM_PER_FT : v);
}

const EIGHTHS = ['', '\u215b', '\u00bc', '\u215c', '\u00bd', '\u215d', '\u00be', '\u215e'];

/**
 * Show a length in feet as 12′6½″ (to the nearest 1/8 inch), or in metric as
 * 3810 mm below a metre and 3.810 m above.
 */
export function formatLength(ft: number, units: Units = 'ft'): string {
  if (units === 'm') {
    const mm = ft * MM_PER_FT;
    return Math.abs(mm) < 1000 ? `${Math.round(mm)} mm` : `${(mm / 1000).toFixed(3)} m`;
  }
  const neg = ft < 0;
  const a = Math.abs(ft);
  let f = Math.floor(a + 1e-9);
  let e = Math.round((a - f) * 96);
  if (e >= 96) {
    f += 1;
    e = 0;
  }
  const inch = Math.floor(e / 8);
  const frac = EIGHTHS[e % 8] ?? '';
  const inches = inch || frac ? `${inch || (frac ? '' : '0')}${frac}\u2033` : '';
  const feet = f || !inches ? `${f}\u2032` : '';
  return `${neg ? '-' : ''}${feet}${inches}`;
}

export function formatArea(sqft: number, units: Units = 'ft'): string {
  return units === 'm' ? `${(sqft * 0.09290304).toFixed(1)} m\u00b2` : `${Math.round(sqft)} sq ft`;
}

/** Round away floating-point noise (to a millionth of a foot, 0.0003 mm). */
export const exact = (v: number): number => Math.round(v * 1e6) / 1e6;
