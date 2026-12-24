import { changedAt, DIGITS, seeded } from "./random.js";
import type { FormalCall, FormalDomain, Step } from "./types.js";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** The value the rule gives a character: its ASCII code minus 48. */
const valueOf = (ch: string) => ch.charCodeAt(0) - 48;
const characters = (value: string): Step[] => [...value].map((ch) => ({ action: "character", args: [valueOf(ch)] }));

/** Only to build inputs that are mostly right: what is right is for the model to say. */
function complete(base: string, value = valueOf): string {
  let out = base;
  while (out.length < 14) {
    const sum = [...out].reverse().reduce((s, ch, i) => s + value(ch) * (2 + (i % 8)), 0);
    out += String(((sum * 10) % 11) % 10);
  }
  return out;
}

const mask = (value: string) => value.replace(/(..)(...)(...)(....)(..)/, "$1.$2.$3/$4-$5");

/** `00.000.000/0000-00` as the characters of the model. */
function maskText(value: unknown): unknown[] | undefined {
  if (typeof value !== "string" || !/^[\dA-Z./-]*$/.test(value)) return undefined;
  const separators: Record<string, string> = { ".": "Dot", "/": "Slash", "-": "Dash" };
  return [...value].map((ch) => separators[ch] ?? { C: valueOf(ch) });
}

export const cnpj: FormalDomain = {
  domain: "cnpj",
  calls: (fn) => {
    const random = seeded(14);
    const numeric = Array.from({ length: 40 }, () => complete(random.text(DIGITS, 12)));
    const alphanumeric = Array.from({ length: 40 }, () => complete(random.text(DIGITS + LETTERS, 12)));
    const tested = fn("cnpj.isValid").tests.flatMap((t) => t.args).filter((a): a is string => typeof a === "string" && /^[\dA-Z]*$/.test(a));
    const values = (valid: string[], alphabet: string) =>
      new Set<string>([
        ...tested,
        ...valid,
        ...[...DIGITS].map((d) => d.repeat(14)),
        // Every single wrong character of a CNPJ; the last two are digits.
        ...[...valid[0]].flatMap((_, at) => changedAt(valid[0], at, at < 12 ? alphabet : DIGITS)),
        // A letter where a check digit goes.
        `${valid[0].slice(0, 13)}A`,
        ...Array.from({ length: 17 }, (_, n) => (valid[1] + valid[2]).slice(0, n))
      ]);
    const calls: FormalCall[] = [];
    for (const [model, options, list, valid] of [
      ["validate_numeric", [], values(numeric, DIGITS), numeric],
      ["validate_alphanumeric", [{ version: 2 }], new Set([...values(alphanumeric, DIGITS + LETTERS), ...numeric]), [...alphanumeric, ...numeric.slice(0, 5)]]
    ] as Array<[string, unknown[], Set<string>, string[]]>) {
      for (const value of list) {
        calls.push({
          fn: "cnpj.isValid",
          model,
          args: [value, ...options],
          input: characters(value),
          answer: (v) => (typeof v === "boolean" ? [{ action: "answer", args: [v] }] : undefined)
        });
      }
      for (let i = 0; i < 25; i++) {
        calls.push({
          fn: "cnpj.generate",
          model,
          args: options.length ? [2] : [],
          input: [],
          answer: (v) => (typeof v === "string" && /^[\dA-Z]+$/.test(v) ? [...characters(v), { action: "generated", args: [] }] : undefined)
        });
      }
      for (const value of valid) {
        calls.push({
          fn: "cnpj.format",
          model: "mask_trace",
          args: [value, ...options],
          input: characters(value),
          answer: (v) => {
            const text = maskText(v);
            return text && [{ action: "formatted", args: [text] }];
          }
        });
        calls.push({
          fn: "cnpj.parse",
          model: "mask_trace",
          args: [mask(value), ...options],
          input: characters(value),
          answer: (v) => (typeof v === "string" && /^[\dA-Z]*$/.test(v) ? [{ action: "parsed", args: [[...v].map(valueOf)] }] : undefined)
        });
      }
    }
    return calls;
  },
  planted: [
    { name: "accepts 14 zeros", fn: "cnpj.isValid", model: "validate_numeric", call: (v: string) => /^\d{14}$/.test(v) && complete(v.slice(0, 12)) === v },
    {
      name: "counts A as 10, not 17",
      fn: "cnpj.isValid",
      model: "validate_alphanumeric",
      call: (v: string) => /^[\dA-Z]{12}\d\d$/.test(v) && !/^(.)\1*$/.test(v) && complete(v.slice(0, 12), (ch) => parseInt(ch, 36)) === v
    },
    { name: "keeps only the digits", fn: "cnpj.format", model: "mask_trace", call: (v: string) => mask(v.replace(/\D/g, "").padStart(14, "0")) }
  ]
};
