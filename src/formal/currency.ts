import { DIGITS, seeded } from "./random.js";
import type { FormalCall, FormalDomain, Step } from "./types.js";

/** An amount typed digit by digit: `-1` is one tenth of the last decimal shown, negative. */
const amount = (minus: boolean, digits: string): Step[] => [
  ...(minus ? [{ action: "minus", args: [] }] : []),
  ...[...digits].map((d) => ({ action: "digit", args: [Number(d)] }))
];

/**
 * `-1.234,56` as the characters of the model. An `R$ ` is left out: whether it is there by default
 * is a pending decision of the contract (docs/findings.md, 1b), so it is not compared.
 */
function shownText(value: unknown): unknown[] | undefined {
  if (typeof value !== "string" || !/^-?(R\$ )?[\d.,-]*$/.test(value)) return undefined;
  const signs: Record<string, string> = { ".": "Dot", ",": "Comma", "-": "Minus" };
  return [...value.replace("R$ ", "")].map((ch) => signs[ch] ?? { D: Number(ch) });
}

const formatted = (v: unknown): Step[] | undefined => {
  const text = shownText(v);
  return text && [{ action: "formatted", args: [text] }];
};

const brl = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 });

/** A right currency.format (`signDisplay: "negative"` gives zero no sign), but for `mistake`. */
const brlLike = (v: number, mistake: Record<string, unknown>) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "negative", ...mistake } as unknown as Intl.NumberFormatOptions).format(v);

export const currency: FormalDomain = {
  domain: "currency",
  calls: () => {
    const random = seeded(100);
    // Around zero, where the sign goes; around a carry; and amounts of 1 to 12 digits.
    const sizes = new Set([
      ...Array.from({ length: 21 }, (_, n) => n),
      ...[994, 996, 9994, 9996, 99994, 99996, 999994, 999996, 9999996, 999999996],
      ...Array.from({ length: 24 }, (_, i) => Number(`${1 + random.below(9)}${random.text(DIGITS, i >> 1)}`))
    ]);
    const calls: FormalCall[] = [];
    for (const [model, precision] of [["text_trace", 2], ["text_trace_whole", 0], ["text_trace_thousandths", 3]] as const) {
      for (const size of sizes) {
        for (const minus of size === 0 ? [false] : [false, true]) {
          const value = Number(`${minus ? "-" : ""}${size}e-${precision + 1}`);
          calls.push({ fn: "currency.format", model, args: precision === 2 ? [value] : [value, { precision }], input: amount(minus, String(size)), answer: formatted });
        }
      }
    }
    // Texts, which reach the libraries that take no fractional number here, and the zero with a sign.
    for (const units of new Set([0, 1, 50, 99, 100, 123456, 100000001, ...Array.from({ length: 10 }, (_, i) => random.below(10 ** (i + 1)))])) {
      for (const minus of [false, true]) {
        const text = `${minus ? "-" : ""}${brl.format(units / 100)}`;
        const input = amount(minus, `${units}0`);
        calls.push({ fn: "currency.format", model: "text_trace", args: [text], input, answer: formatted });
        calls.push({
          fn: "currency.parse",
          model: "text_trace",
          args: [text],
          input,
          answer: (v) => {
            if (typeof v !== "number") return undefined;
            const read = Math.round(v * 100);
            // `+ 0` turns -0 into 0: JSON has no other way to write it.
            return Math.abs(v - read / 100) < 1e-9 * Math.max(1, Math.abs(v)) ? [{ action: "parsed", args: [read + 0] }] : undefined;
          }
        });
      }
    }
    return calls;
  },
  planted: [
    {
      name: "keeps the sign of an amount that rounds to zero",
      fn: "currency.format",
      model: "text_trace",
      call: (v: number | string) => (typeof v === "number" ? brlLike(v, { signDisplay: "auto" }) : v)
    },
    { name: "cuts instead of rounding", fn: "currency.format", model: "text_trace", call: (v: number | string) => (typeof v === "number" ? brlLike(v, { roundingMode: "trunc" }) : v) },
    ...(["text_trace_whole", "text_trace_thousandths"] as const).map((model) => ({
      name: `always shows 2 decimals (${model})`,
      fn: "currency.format",
      model,
      call: (v: number) => brlLike(v, {})
    })),
    { name: "forgets the thousands dot", fn: "currency.format", model: "text_trace", call: (v: number | string) => (typeof v === "number" ? brlLike(v, { useGrouping: false }) : v) }
  ]
};
