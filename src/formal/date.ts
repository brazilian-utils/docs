import { domainOf, type Part } from "./builders.js";
import { seeded } from "./random.js";
import type { FormalCall, FormalDomain, Step } from "./types.js";
import { wordsOf } from "./words.js";

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEKDAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const DATE_WORDS = new Map<string, unknown>([["primeiro", "Primeiro"], ...MONTHS.map((m, i): [string, unknown] => [m, { Month: i + 1 }]), ...WEEKDAYS.map((d, i): [string, unknown] => [d, { Weekday: i }])]);

const written = (v: unknown): Step[] | undefined => {
  const words = wordsOf(v, DATE_WORDS, (w) => ({ W: w }));
  return words && [{ action: "written", args: [words] }];
};

const words: Part = {
  calls: () => {
    const random = seeded(365);
    const two = (n: number) => String(n).padStart(2, "0");
    const dates = [
      ...Array.from({ length: 31 }, (_, i) => [2024, 1, i + 1]),
      ...Array.from({ length: 12 }, (_, i) => [2023, i + 1, 1]),
      ...[[2024, 2, 29], [2000, 2, 29], [1900, 2, 28], [1900, 3, 1], [2100, 2, 28], [2100, 3, 1], [1, 1, 1], [9999, 12, 31], [1000, 5, 5], [1100, 6, 6]],
      ...Array.from({ length: 15 }, () => [1 + random.below(9999), 1 + random.below(12), 1 + random.below(28)])
    ];
    return dates.flatMap(([y, m, d]): FormalCall[] => {
      const iso = `${String(y).padStart(4, "0")}-${two(m)}-${two(d)}`;
      const br = `${two(d)}/${two(m)}/${String(y).padStart(4, "0")}`;
      const input = (weekday: boolean): Step[] => [...String(y)].map((c) => ({ action: "year_digit", args: [Number(c)] as unknown[] })).concat({ action: "date", args: [m, d, weekday] });
      return [
        { fn: "date.convertToWords", model: "words", args: [iso], input: input(false), answer: written },
        { fn: "date.convertToWords", model: "words", args: [br], input: input(false), answer: written },
        { fn: "date.convertToWords", model: "words", args: [iso, { weekday: true }], input: input(true), answer: written }
      ];
    });
  },
  planted: [{ name: "writes um for the first day", fn: "date.convertToWords", model: "words", call: () => "um de janeiro de dois mil e vinte e quatro" }]
};

const MOVABLE: Array<[holiday: string, name: RegExp]> = [
  ["Carnaval", /^carnaval/i],
  ["SextaFeiraSanta", /^(sexta-feira santa|paixão de cristo)/i],
  ["Pascoa", /^páscoa/i],
  ["CorpusChristi", /^corpus christi/i]
];

/** A field of a value, whatever the case each language gives its name. */
const field = (value: unknown, name: string): unknown => Object.entries(value ?? {}).find(([k]) => k.toLowerCase() === name)?.[1];

/** The month and day of a date as the runners write it: `2024-03-31`, with or without a time. */
function monthDay(date: unknown): [number, number] | undefined {
  const m = typeof date === "string" ? /^\d{4}-(\d\d)-(\d\d)/.exec(date) : null;
  return m ? [Number(m[1]), Number(m[2])] : undefined;
}

const holidays: Part = {
  calls: () =>
    // Every year the contract covers.
    Array.from({ length: 200 }, (_, i) => 1900 + i).map(
      (year): FormalCall => ({
        fn: "date.getHolidays",
        model: "holidays",
        args: [{ year }],
        input: [{ action: "year", args: [year] }],
        answer: (v) => {
          if (!Array.isArray(v)) return undefined;
          const steps: Step[] = [];
          for (const [holiday, name] of MOVABLE) {
            const days = v.filter((h) => name.test(String(field(h, "name")))).map((h) => monthDay(field(h, "date")));
            if (days.includes(undefined)) return undefined;
            // A library that does not list one of them is for the contract's tests to notice.
            if (days.length) steps.push({ action: "listed", args: [holiday, days] });
          }
          return steps.length ? [...steps, { action: "end", args: [] }] : undefined;
        }
      })
    ),
  planted: [
    { name: "Easter without the exception of 1954 and 1981", fn: "date.getHolidays", model: "holidays", call: ({ year }: { year: number }) => [{ name: "Páscoa", date: naiveEaster(year) }] }
  ]
};

/** The Sunday after the full moon, without moving the moon in the two cases the rule moves it. */
function naiveEaster(year: number): string {
  const moon = new Date(Date.UTC(year, 2, 21 + ((19 * (year % 19) + 24) % 30)));
  const easter = new Date(moon.getTime() + (7 - moon.getUTCDay()) * 86400000);
  return easter.toISOString().slice(0, 10);
}

const DAY = 86400000;
const dayOf = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY;
const isoOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

interface BusinessOptions {
  includeOptional?: boolean;
  includeSaturday?: boolean;
}

const asked = (iso: string, { includeOptional = true, includeSaturday = false }: BusinessOptions = {}): Step[] => {
  const [y, m, d] = iso.split("-").map(Number);
  return [
    { action: "year", args: [y] },
    { action: "month", args: [m] },
    { action: "day", args: [d, includeOptional, includeSaturday] }
  ];
};
const yesOrNo = (action: string) => (v: unknown): Step[] | undefined => (typeof v === "boolean" ? [{ action, args: [v] }] : undefined);

/** Around every kind of holiday, and any other day. From 2003 on, as the model. */
function businessDates(): string[] {
  const random = seeded(2003);
  const around = ["2024-02-13", "2024-05-30", "2025-04-18", "2023-11-20", "2024-11-20", "2024-11-02", "2024-10-06", "2020-10-04", "2020-11-15", "2024-02-29", "2024-12-25", "2003-04-21", "2099-09-07"];
  return [
    ...new Set([
      ...around.flatMap((iso) => [-1, 0, 1].map((n) => isoOf(dayOf(iso) + n))),
      ...["2024-01-01", "2024-01-06", "2024-01-07", "2024-09-07"],
      ...Array.from({ length: 20 }, () => isoOf(dayOf("2003-06-01") + random.below(35000)))
    ])
  ];
}

const businessDays: Part = {
  calls: () => {
    const model = "business_trace";
    const random = seeded(30);
    const options: Array<BusinessOptions | undefined> = [undefined, { includeOptional: false }, { includeSaturday: true }];
    const calls: FormalCall[] = [];
    for (const iso of businessDates()) {
      const $date = { $date: iso };
      calls.push({ fn: "date.isHoliday", model, args: [{ targetDate: $date }], input: asked(iso), answer: yesOrNo("is_holiday") });
      for (const o of options) {
        const input = asked(iso, o);
        const rest = o ? [o] : [];
        const [amount, length] = [random.below(11), random.below(16)];
        const moved = (back: boolean) => (v: unknown): Step[] | undefined =>
          typeof v === "string" && /^\d{4}-\d\d-\d\d/.test(v) ? [{ action: "moved", args: [amount, back, back ? dayOf(iso) - dayOf(v) : dayOf(v) - dayOf(iso)] }] : undefined;
        calls.push(
          { fn: "date.isBusinessDay", model, args: [$date, ...rest], input, answer: yesOrNo("is_business_day") },
          { fn: "date.addBusinessDays", model, args: [$date, amount, ...rest], input, answer: moved(false) },
          { fn: "date.subBusinessDays", model, args: [$date, amount, ...rest], input, answer: moved(true) },
          {
            fn: "date.differenceInBusinessDays",
            model,
            args: [{ $date: isoOf(dayOf(iso) + length) }, $date, ...rest],
            input,
            answer: (v) => (Number.isInteger(v) ? [{ action: "difference", args: [length, v] }] : undefined)
          }
        );
      }
    }
    return calls;
  },
  planted: [
    { name: "takes a holiday for a business day", fn: "date.isBusinessDay", model: "business_trace", call: ({ $date }: { $date: string }) => ![0, 6].includes(new Date(`${$date}T00:00:00Z`).getUTCDay()) },
    { name: "never a holiday", fn: "date.isHoliday", model: "business_trace", call: () => false },
    { name: "adds calendar days", fn: "date.addBusinessDays", model: "business_trace", call: ({ $date }: { $date: string }, n: number) => isoOf(dayOf($date) + n) },
    { name: "goes forward", fn: "date.subBusinessDays", model: "business_trace", call: ({ $date }: { $date: string }, n: number) => isoOf(dayOf($date) + n) },
    { name: "counts calendar days", fn: "date.differenceInBusinessDays", model: "business_trace", call: (a: { $date: string }, b: { $date: string }) => dayOf(a.$date) - dayOf(b.$date) }
  ]
};

export const date: FormalDomain = domainOf("date", holidays, words, businessDays);
