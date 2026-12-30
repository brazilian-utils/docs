import type { ContractFunction } from "../core/model.js";
import { changedAt, DIGITS, seeded } from "./random.js";
import type { FormalCall, FormalDomain, PlantedMistake, Step } from "./types.js";

/**
 * The parts most domains are made of. Each gives the calls of one model of `contract/_models`, and
 * the mistakes that model must catch:
 *
 *   - `numbers`: isValid and generate, with `number.spock`.
 *   - `masks`: format and parse, with `mask.spock`.
 *   - `agreement`: isValid with get or getInfo, with `agreement.spock`.
 */
export interface Part {
  calls: (fn: (id: string) => ContractFunction) => FormalCall[];
  planted: PlantedMistake[];
}

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** A character in the models: its ASCII code minus 48. */
export const symbolOf = (ch: string) => ch.charCodeAt(0) - 48;

export const symbols = (value: string): Step[] => [...value].map((ch) => ({ action: "symbol", args: [symbolOf(ch)] }));

const isSymbols = (v: unknown): v is string => typeof v === "string" && /^[\dA-Z]*$/.test(v);

/** The text arguments of a contract function's tests, without separators: the models read bare numbers. */
export const testedTexts = (fn: ContractFunction): string[] => [
  ...new Set(
    fn.tests
      .filter((t) => t.args.length === 1)
      .map((t) => t.args[0])
      .filter((a): a is string => typeof a === "string")
      .map((a) => a.replace(/[\s./-]/g, ""))
      .filter(isSymbols)
  )
];

export const answered = (v: unknown): Step[] | undefined => (typeof v === "boolean" ? [{ action: "answer", args: [v] }] : undefined);

/** Every run of the digits at `at`: one of them is right, and the model says which. */
function everyDigitAt(value: string, at: number[]): string[] {
  if (at.length === 0) return [value];
  const [first, ...rest] = at;
  return [...DIGITS].flatMap((d) => everyDigitAt(value.slice(0, first) + d + value.slice(first + 1), rest));
}

export interface NumberOptions {
  domain: string;
  model?: string;
  /** Default `<domain>.isValid`. */
  fn?: string;
  /** Valid numbers to start from. They only make the inputs: what is right is for the model to say. */
  like: string[];
  /** Positions of the check digits (from the end when negative), tried with every digit. */
  checks?: number[];
  /** Positions whose digits are changed at random before that. Default: every digit but the check digits. */
  free?: number[];
  /** How many of those numbers, for each of `like` (default: 4). */
  bases?: number;
  /** What a wrong character may be. */
  alphabet?: string;
  /** The arguments of a value. */
  args?: (value: string) => unknown[];
  /** Also the texts of the contract's tests (default: true). Not when they are of another model. */
  tested?: boolean;
  /** The numbers the model is about, when they are not all (a model of one length). */
  only?: (value: string) => boolean;
  /** Other numbers to try. */
  more?: string[];
  generate?: { fn: string; args?: unknown[] };
}

export function numbers(o: NumberOptions): Part {
  const { domain, model = "validate", fn: id = `${domain}.isValid`, like, checks = [], alphabet = DIGITS, args = (v) => [v], tested = true } = o;
  const inputs = (fn: (id: string) => ContractFunction): Set<string> => {
    const random = seeded(like.join("").length);
    const values = new Set<string>([...like, ...(o.more ?? [])]);
    const letters = like.some((v) => /[A-Z]/.test(v));
    if (tested) for (const v of testedTexts(fn(id))) if (letters || !/[A-Z]/.test(v)) values.add(v);
    for (const value of like) {
      const at = checks.map((c) => (c < 0 ? value.length + c : c));
      const free = o.free ?? [...value].map((_, i) => i).filter((i) => !at.includes(i));
      for (let i = 0; i < (o.bases ?? 4); i++) {
        const base = [...value].map((ch, k) => (free.includes(k) && /\d/.test(ch) && random.below(3) > 0 ? random.pick(DIGITS) : ch)).join("");
        for (const v of everyDigitAt(base, at)) values.add(v);
      }
      // Too short and too long.
      values.add("").add(value.slice(0, -1)).add(value.slice(1)).add(`${value}0`).add(`0${value}`);
      for (const d of DIGITS) values.add(d.repeat(value.length));
    }
    // One number with each character changed to two others, and each pair of neighbors swapped.
    const [first] = like;
    [...first].forEach((_, at) => {
      const wrong = changedAt(first, at, alphabet);
      values.add(random.pick(wrong)).add(random.pick(wrong));
      if (at > 0) values.add(first.slice(0, at - 1) + first[at] + first[at - 1] + first.slice(at + 1));
    });
    return new Set([...values].filter(o.only ?? (() => true)));
  };
  return {
    calls: (fn) => {
      const calls: FormalCall[] = [...inputs(fn)].map((value) => ({ fn: id, model, args: args(value), input: symbols(value), answer: answered }));
      if (o.generate) {
        const { fn: generate, args: generateArgs = [] } = o.generate;
        for (let i = 0; i < 10; i++) {
          calls.push({
            fn: generate,
            model,
            args: generateArgs,
            input: [],
            answer: (v) => (isSymbols(v) ? [...symbols(v), { action: "answer", args: [true] }] : undefined)
          });
        }
      }
      return calls;
    },
    // Both, so that the calls of every model have a valid number and an invalid one.
    planted: [
      { name: `accepts everything (${model})`, fn: id, model, call: () => true },
      { name: `refuses everything (${model})`, fn: id, model, call: () => false }
    ]
  };
}

/** Write `value` in a mask: `000.000` has a `0` for each character. */
export function masked(value: string, mask: string): string {
  let i = 0;
  return [...mask].map((ch) => (ch === "0" ? value[i++] : ch)).join("");
}

export interface MaskOptions {
  domain: string;
  mask: string;
  values: string[];
  /** The mask model followed. */
  model?: string;
  /** Functions the domain has. */
  parse?: boolean;
}

const text = (action: string) => (v: unknown): Step[] | undefined =>
  typeof v === "string" && /^[\x20-\x7e]*$/.test(v) ? [{ action, args: [[...v].map(symbolOf)] }] : undefined;

export function masks({ domain, mask, values, model = "mask_trace", parse = true }: MaskOptions): Part {
  const list = [...new Set(values)];
  return {
    calls: () =>
      list.flatMap((value) => [
        { fn: `${domain}.format`, model, args: [value], input: symbols(value), answer: text("formatted") },
        ...(parse ? [{ fn: `${domain}.parse`, model, args: [masked(value, mask)], input: symbols(value), answer: text("parsed") }] : [])
      ]),
    planted: [
      { name: `writes no mask (${model})`, fn: `${domain}.format`, model, call: (v: string) => v },
      ...(parse ? [{ name: `keeps the mask (${model})`, fn: `${domain}.parse`, model, call: (v: string) => v }] : [])
    ]
  };
}

/** `size` numbers in the shape of a mask, always the same ones. */
export function randomNumbers(length: number, size = 10): string[] {
  const random = seeded(length);
  return Array.from({ length: size }, () => random.text(DIGITS, length));
}

/** `isValid(x)` is true exactly when `get(x)` finds something, for the texts of the tests of both. */
export function agreement(domain: string, get: "get" | "getInfo", more: string[] = [], options: unknown[] = []): Part {
  const [isValid, find] = [`${domain}.isValid`, `${domain}.${get}`];
  return {
    calls: (fn) => {
      const texts = [isValid, find].flatMap((id) =>
        fn(id)
          .tests.filter((t) => t.args.length === 1)
          .map((t) => t.args[0])
          .filter((a): a is string => typeof a === "string")
      );
      return [...new Set([...texts, ...more])].map((value) => ({
        fn: find,
        model: "agree",
        args: [value, ...options],
        also: { fn: isValid, args: [value, ...options] },
        input: [],
        answer: (found, valid) =>
          typeof valid === "boolean" && found !== undefined
            ? [
                { action: "valid", args: [valid] },
                { action: "found", args: [found !== null] }
              ]
            : undefined
      }));
    },
    planted: [
      { name: `${get} finds nothing for a valid value`, fn: find, model: "agree", call: () => null, other: () => true },
      { name: `${get} finds something for an invalid value`, fn: find, model: "agree", call: () => ({}), other: () => false }
    ]
  };
}

export const domainOf = (domain: string, ...parts: Part[]): FormalDomain => ({
  domain,
  calls: (fn) => parts.flatMap((p) => p.calls(fn)),
  planted: parts.flatMap((p) => p.planted)
});
