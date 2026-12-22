/**
 * House-number numerology, as commonly practised in India for a flat or house.
 * This is a tradition, not a measurement: the app shows it as one line among
 * facts, never as a reason on its own.
 */

/** Letter values in the Chaldean system (no letter is 9). */
const CHALDEAN: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 8, G: 3, H: 5, I: 1, J: 1, K: 2, L: 3, M: 4,
  N: 5, O: 7, P: 8, Q: 1, R: 2, S: 3, T: 4, U: 6, V: 6, W: 6, X: 5, Y: 1, Z: 7,
};

/** Letter values in the Pythagorean system: A–I are 1–9, then the count starts again. */
const pythagorean = (c: string): number => ((c.charCodeAt(0) - 65) % 9) + 1;

export interface NumberMeaning {
  planet: string;
  meaning: string;
  /** How the number is usually seen for a family home. */
  tone: 'good' | 'ok' | 'avoid';
}

export const NUMBER_MEANING: Record<number, NumberMeaning> = {
  1: { planet: 'Sun', meaning: 'Independence, leadership, new starts. Suits people who live alone or lead.', tone: 'ok' },
  2: { planet: 'Moon', meaning: 'Calm, partnership, care. Suits couples; can feel emotional.', tone: 'good' },
  3: { planet: 'Jupiter', meaning: 'Growth, learning, family harmony and good fortune.', tone: 'good' },
  4: { planet: 'Rahu', meaning: 'Hard work and discipline; often said to bring delays.', tone: 'avoid' },
  5: { planet: 'Mercury', meaning: 'Activity, communication, travel and business. Lively, less settled.', tone: 'ok' },
  6: { planet: 'Venus', meaning: 'Love, comfort, beauty and family. Widely seen as a happy home.', tone: 'good' },
  7: { planet: 'Ketu', meaning: 'Reflection, study and spirituality; can feel withdrawn.', tone: 'ok' },
  8: { planet: 'Saturn', meaning: 'Effort, responsibility, slow and steady results; often given remedies.', tone: 'avoid' },
  9: { planet: 'Mars', meaning: 'Energy, courage, completion; can bring arguments.', tone: 'ok' },
};

/** Add digits until one digit is left, keeping the steps for display. */
export function reduce(n: number): { value: number; steps: number[] } {
  const steps = [n];
  while (n > 9) {
    n = String(n).split('').reduce((s, d) => s + Number(d), 0);
    steps.push(n);
  }
  return { value: n, steps };
}

export interface HouseNumber {
  /** The flat number as given, tidied, such as "D 1301". */
  text: string;
  /** From the digits alone, the reading most people use. 0 when there are no digits. */
  value: number;
  /** For example "1 + 3 + 0 + 1 = 5". */
  working: string;
  /** With the wing letters too, by each letter system; null when there are no letters. */
  withLetters: { letters: string; chaldean: number; pythagorean: number } | null;
}

/**
 * Read a flat number such as "D 1301", "H-903" or "1301" and work out its
 * house number. Only the digits count for `value`; letters are read separately.
 */
export function houseNumber(input: string): HouseNumber | null {
  const text = input.trim().toUpperCase().replace(/\s+/g, ' ');
  const digits = text.replace(/\D/g, '').split('').map(Number);
  const letters = text.replace(/[^A-Z]/g, '');
  if (!digits.length && !letters) return null;
  const sum = digits.reduce((s, d) => s + d, 0);
  const r = reduce(sum);
  const working = digits.length
    ? `${digits.join(' + ')} = ${r.steps.join(' → ')}`
    : '';
  let withLetters: HouseNumber['withLetters'] = null;
  if (letters) {
    const c = letters.split('').reduce((s, ch) => s + (CHALDEAN[ch] ?? 0), 0);
    const p = letters.split('').reduce((s, ch) => s + pythagorean(ch), 0);
    withLetters = { letters, chaldean: reduce(c + sum).value, pythagorean: reduce(p + sum).value };
  }
  return { text, value: digits.length ? r.value : 0, working, withLetters };
}
