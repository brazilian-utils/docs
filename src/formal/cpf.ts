import { changedAt, DIGITS, seeded } from "./random.js";
import type { FormalCall, FormalDomain, Step } from "./types.js";

const digits = (value: string): Step[] => [...value].map((d) => ({ action: "digit", args: [Number(d)] }));

/** Only to build inputs that are mostly right: what is right is for the model to say. */
function complete(base: string): string {
  let value = base;
  for (const length of [9, 10]) {
    const sum = [...value].reduce((s, d, i) => s + Number(d) * (length + 1 - i), 0);
    value += String(((sum * 10) % 11) % 10);
  }
  return value;
}

/** `000.000.000-00` as the characters of the model. */
function maskText(value: unknown): unknown[] | undefined {
  if (typeof value !== "string" || !/^[\d.-]*$/.test(value)) return undefined;
  return [...value].map((ch) => (ch === "." ? "Dot" : ch === "-" ? "Dash" : { D: Number(ch) }));
}

/** Two CPFs one digit apart, both valid: the typos the rule misses (model `limit_some_typos_pass`). */
const RULE_MISSES = ["12345678909", "22345678909", "00000003700", "00000203700"];

export const cpf: FormalDomain = {
  domain: "cpf",
  calls: (fn) => {
    const random = seeded(11);
    const valid = Array.from({ length: 40 }, () => complete(random.text(DIGITS, 9)));
    const values = new Set<string>([
      ...fn("cpf.isValid").tests.flatMap((t) => t.args).filter((a): a is string => typeof a === "string" && /^\d*$/.test(a)),
      ...valid,
      ...RULE_MISSES,
      ...[...DIGITS].map((d) => d.repeat(11)),
      // Every single wrong digit of two CPFs.
      ...valid.slice(0, 2).flatMap((v) => [...v].flatMap((_, at) => changedAt(v, at, DIGITS))),
      // Too short and too long.
      ...Array.from({ length: 14 }, (_, n) => (valid[2] + valid[3]).slice(0, n)),
      ...Array.from({ length: 40 }, () => random.text(DIGITS, 11))
    ]);
    const calls: FormalCall[] = [...values].map((value) => ({
      fn: "cpf.isValid",
      model: "validate",
      args: [value],
      input: digits(value),
      answer: (v) => (typeof v === "boolean" ? [{ action: "answer", args: [v] }] : undefined)
    }));
    for (let i = 0; i < 25; i++) {
      calls.push({
        fn: "cpf.generate",
        model: "validate",
        args: [],
        input: [],
        answer: (v) => (typeof v === "string" && /^\d+$/.test(v) ? [...digits(v), { action: "answer", args: [true] }] : undefined)
      });
    }
    for (const value of [...valid, ...RULE_MISSES]) {
      calls.push({
        fn: "cpf.format",
        model: "mask_trace",
        args: [value],
        input: digits(value),
        answer: (v) => {
          const text = maskText(v);
          return text && [{ action: "formatted", args: [text] }];
        }
      });
      calls.push({
        fn: "cpf.parse",
        model: "mask_trace",
        args: [value.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4")],
        input: digits(value),
        answer: (v) => (typeof v === "string" && /^\d*$/.test(v) ? [{ action: "parsed", args: [[...v].map(Number)] }] : undefined)
      });
    }
    return calls;
  },
  planted: [
    { name: "accepts repeated digits", fn: "cpf.isValid", model: "validate", call: (v: string) => v.length === 11 && complete(v.slice(0, 9)) === v },
    { name: "checks only the last digit", fn: "cpf.isValid", model: "validate", call: (v: string) => v.length === 11 && !/^(.)\1*$/.test(v) && complete(v.slice(0, 9)).at(-1) === v.at(-1) },
    { name: "writes a dot for the dash", fn: "cpf.format", model: "mask_trace", call: (v: string) => v.replace(/(...)(...)(...)(..)/, "$1.$2.$3.$4") }
  ]
};
