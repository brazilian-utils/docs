import type { Part } from "./builders.js";
import { DIGITS, seeded } from "./random.js";
import type { FormalCall, Step } from "./types.js";

/** The words of `contract/_models/words.spock`, as `spock trace` reads them. */
const WORDS = new Map<string, unknown>([
  ...["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"].map(
    (w, i): [string, unknown] => [w, { N: i }]
  ),
  ...["vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa", "cem"].map((w, i): [string, unknown] => [w, { N: 10 * (i + 2) }]),
  ...["duzent", "trezent", "quatrocent", "quinhent", "seiscent", "setecent", "oitocent", "novecent"].flatMap((w, i): Array<[string, unknown]> => [
    [`${w}os`, { N: 100 * (i + 2) }],
    [`${w}as`, { F: 100 * (i + 2) }]
  ]),
  ["uma", { F: 1 }],
  ["duas", { F: 2 }],
  ...["cento", "e", "mil", "de", "menos", "real", "reais", "centavo", "centavos"].map((w): [string, unknown] => [w, w[0].toUpperCase() + w.slice(1)]),
  ...["mi", "bi", "tri"].flatMap((w, i): Array<[string, unknown]> => [
    [`${w}lhão`, { Lhao: i + 2 }],
    [`${w}lhões`, { Lhoes: i + 2 }]
  ])
]);

/**
 * A text as words of the model, or undefined when it has another word. The case and the commas are a
 * pending decision of the contract (docs/findings.md, 1b), so they are not compared.
 */
export function wordsOf(text: unknown, others: Map<string, unknown> = new Map(), wrap = (w: unknown) => w): unknown[] | undefined {
  if (typeof text !== "string" || !text) return undefined;
  const words = text.toLowerCase().replaceAll(",", "").split(" ").map((w) => others.get(w) ?? (WORDS.has(w) ? wrap(WORDS.get(w)) : undefined));
  return words.includes(undefined) ? undefined : words;
}

const written = (v: unknown): Step[] | undefined => {
  const words = wordsOf(v);
  return words && [{ action: "written", args: [words] }];
};

/** An integer as the models read it: digit by digit, and then what changes it. */
const typed = (n: number, ...then: string[]): Step[] => [
  ...[...String(Math.abs(n))].map((d) => ({ action: "digit", args: [Number(d)] })),
  ...[...(n < 0 ? ["negative"] : []), ...then].map((action) => ({ action, args: [] }))
];

/** Integers of every size and shape: the ends, round ones, and random ones. */
function integers(): number[] {
  const random = seeded(999);
  return [
    ...new Set([
      ...Array.from({ length: 130 }, (_, n) => n),
      ...[200, 201, 300, 345, 400, 500, 600, 700, 800, 900, 999],
      ...[1e3, 1e6, 1e9, 1e12].flatMap((s) => [s, 2 * s, 21 * s, 100 * s, 101 * s, 200 * s, s + 1, s + 21, s + 100, s + 101, s + 200, s + 345, 999 * s]),
      1001000, 1002100, 1000001000, 1001001001, 2000002000,
      ...Array.from({ length: 28 }, (_, i) => Number(`${1 + random.below(9)}${random.text(DIGITS, i % 14)}`))
    ])
  ];
}

export const numberWords: Part = {
  calls: () =>
    integers().flatMap((n): FormalCall[] => [
      { fn: "number.convertToWords", model: "trace", args: [n], input: typed(n), answer: written },
      { fn: "number.convertToWords", model: "trace", args: [n, { gender: "feminine" }], input: typed(n, "feminine"), answer: written },
      ...(n > 0 && n % 7 === 0 ? [{ fn: "number.convertToWords", model: "trace", args: [-n], input: typed(-n), answer: written }] : [])
    ]),
  planted: [
    { name: "writes um mil", fn: "number.convertToWords", model: "trace", call: (n: number) => (n === 1000 ? "um mil" : n === 1 ? "um" : "zero") },
    { name: "always writes zero", fn: "number.convertToWords", model: "trace", call: () => "zero" }
  ]
};

export const currencyWords: Part = {
  calls: () => {
    const random = seeded(77);
    const cents = new Set([
      ...Array.from({ length: 101 }, (_, n) => n),
      ...integers().filter((n) => n < 1e12).flatMap((n) => [100 * n, 100 * n + 1 + random.below(99)])
    ]);
    return [...cents].flatMap((c) =>
      (c > 0 && c % 5 === 0 ? [c, -c] : [c]).map((v): FormalCall => ({ fn: "currency.convertToWords", model: "words_trace", args: [v / 100], input: typed(v), answer: written }))
    );
  },
  planted: [{ name: "forgets the de after a round million", fn: "currency.convertToWords", model: "words_trace", call: (v: number) => (v === 1e6 ? "um milhão reais" : v === 0 ? "zero reais" : "") }]
};
