/**
 * Deterministic full-period permutation & helper utilities for the
 * 100,000-question instant bank (50,000 Qudurat + 50,000 Nafis Grade 9).
 */

export const BANK_TOTAL_PER_TRACK = 50_000;

// gcd(3571, 50000) === 1 (3571 is prime and does not divide 2 or 5),
// so x -> (x * 3571 + 12917) % 50000 is a bijection over [0 .. 49999].
const PERM_MULT = 3571;
const PERM_ADD = 12917;

export function permuteIndex(cursor: number, salt = 0): number {
  const c = ((Math.trunc(cursor) % BANK_TOTAL_PER_TRACK) + BANK_TOTAL_PER_TRACK) % BANK_TOTAL_PER_TRACK;
  const s = ((Math.trunc(salt) % BANK_TOTAL_PER_TRACK) + BANK_TOTAL_PER_TRACK) % BANK_TOTAL_PER_TRACK;
  return (c * PERM_MULT + PERM_ADD + s) % BANK_TOTAL_PER_TRACK;
}

/** Fast deterministic PRNG (Mulberry32) seeded by question index. */
export function makeRng(seed: number): () => number {
  let t = (seed + 0x6d2b79f5) | 0;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pickOne<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickDistinct<T>(rng: () => number, arr: readonly T[], count: number): T[] {
  const pool = [...arr];
  const out: T[] = [];
  const lim = Math.min(count, pool.length);
  for (let i = 0; i < lim; i++) {
    const idx = Math.floor(rng() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

/**
 * Deterministically shuffles 4 distinct options and returns the tuple + correctIndex.
 * If duplicates ever sneak into distractors, it appends a clean numeric/label fallback.
 */
export function finalizeFourOptions(
  rng: () => number,
  correct: string,
  distractors: string[],
  fallbackUnit = ''
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const seen = new Set<string>([correct.trim()]);
  const uniq: string[] = [correct.trim()];

  for (const d of distractors) {
    const clean = d.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    uniq.push(clean);
    if (uniq.length === 4) break;
  }

  let step = 1;
  const numMatch = correct.match(/(-?\d+(?:\.\d+)?)/);
  while (uniq.length < 4) {
    let cand: string;
    if (numMatch) {
      const base = Number(numMatch[1]);
      const delta = step % 2 === 1 ? step * 2 : -step * 2;
      const alt = Number.isInteger(base) ? String(base + delta) : (base + delta * 0.5).toFixed(1);
      cand = `${alt}${fallbackUnit ? ` ${fallbackUnit}` : ''}`;
    } else {
      cand = `${correct} (بديل ${step})`;
    }
    if (!seen.has(cand)) {
      seen.add(cand);
      uniq.push(cand);
    }
    step++;
  }

  // Fisher-Yates shuffle
  const items = uniq.map((text, idx) => ({ text, isCorrect: idx === 0 }));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  const correctIndex = Math.max(0, items.findIndex((it) => it.isCorrect)) as 0 | 1 | 2 | 3;
  return {
    options: [items[0].text, items[1].text, items[2].text, items[3].text],
    correctIndex,
  };
}

export function buildNumericDistractors(
  correct: number,
  unit = '',
  spreads: number[] = [1, 2, -1, -2, 3, 5, -3, 10]
): string[] {
  const fmt = (n: number) => {
    const v = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
    return unit ? `${v} ${unit}` : v;
  };
  const out: string[] = [];
  for (const d of spreads) {
    const cand = correct + d;
    if (cand === correct) continue;
    if (correct > 0 && cand <= 0) continue;
    out.push(fmt(cand));
  }
  return out;
}

export function formatQId(prefix: 'Q' | 'N9', indexZeroBased: number): string {
  const num = String(indexZeroBased + 1).padStart(5, '0');
  return `${prefix}-${num}`;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

// Persistent cursor storage per track+focus so every click gives fresh never-repeated IDs
const CURSOR_PREFIX = 'duroos_tajheez_bank_cursor_v1_';
const SALT_PREFIX = 'duroos_tajheez_bank_salt_v1_';

export interface BankCursorState {
  cursor: number;
  salt: number;
  solvedCount: number;
}

export function loadBankCursor(key: string): BankCursorState {
  try {
    const rawC = window.localStorage.getItem(`${CURSOR_PREFIX}${key}`);
    const rawS = window.localStorage.getItem(`${SALT_PREFIX}${key}`);
    const cursor = rawC ? Math.max(0, Math.min(BANK_TOTAL_PER_TRACK, parseInt(rawC, 10) || 0)) : 0;
    const salt = rawS ? parseInt(rawS, 10) || 0 : 0;
    return { cursor, salt, solvedCount: cursor };
  } catch {
    return { cursor: 0, salt: 0, solvedCount: 0 };
  }
}

export function saveBankCursor(key: string, cursor: number, salt: number): void {
  try {
    window.localStorage.setItem(`${CURSOR_PREFIX}${key}`, String(cursor));
    window.localStorage.setItem(`${SALT_PREFIX}${key}`, String(salt));
  } catch {
    // ignore storage errors
  }
}

export function resetBankCursor(key: string): BankCursorState {
  const nextSalt = Math.floor(Math.random() * 49_000) + 1;
  saveBankCursor(key, 0, nextSalt);
  return { cursor: 0, salt: nextSalt, solvedCount: 0 };
}
