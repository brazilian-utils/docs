/** A small seeded generator (mulberry32): the same inputs on every run and every machine. */
export function seeded(seed: number) {
  let a = seed;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = (n: number) => Math.floor(next() * n);
  return { below, pick: (from: string | string[]) => from[below(from.length)], text: (from: string, length: number) => Array.from({ length }, () => from[below(from.length)]).join("") };
}

export const DIGITS = "0123456789";

/** Every copy of `value` with the character at `at` changed to another one of `alphabet`. */
export const changedAt = (value: string, at: number, alphabet: string): string[] =>
  [...alphabet].filter((ch) => ch !== value[at]).map((ch) => value.slice(0, at) + ch + value.slice(at + 1));
