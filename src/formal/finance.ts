import { agreement, answered, domainOf, masks, numbers, randomNumbers, symbols, type Part } from "./builders.js";
import { changedAt, DIGITS, seeded } from "./random.js";
import type { FormalCall, FormalDomain, Step } from "./types.js";

const BANK_LINE = "00190000090114971860168524522114675860000102656";
const BARCODE = "00196758600001026560000001149718606852452211";
const COLLECTION_10 = "836200000005667800481000180975657313001589636081";
const COLLECTION_11 = "848900000002404201622015806051904292586034111220";
/** A collection line without the check digit of each block is its barcode. */
const barcodeOf = (line: string) => line.replace(/(\d{11})\d/g, "$1");

/** `bankAccount.isValid` with a rule of its own: `agency` + account + digit, as the model reads them. */
function bank(code: string, model: string, accounts: string[], only?: (v: string) => boolean): Part {
  return numbers({
    domain: "bankAccount",
    model,
    tested: false,
    only,
    like: accounts,
    checks: [-1],
    bases: 3,
    // Two of the banks write a check digit of 10 as a letter.
    more: accounts.flatMap((v) => ["P", "X"].map((letter) => v.slice(0, -1) + letter)),
    args: (v) => [{ bankCode: code, agency: v.slice(0, 4), account: v.slice(4, -1), digit: v.slice(-1) }]
  });
}

/** The generic rule also takes two check digits. */
const twoDigits: Part = {
  calls: () => {
    const random = seeded(246);
    return Array.from({ length: 3 }, () => random.text(DIGITS, 12)).flatMap((base) =>
      Array.from({ length: 100 }, (_, i): FormalCall => {
        const digit = String(i).padStart(2, "0");
        return {
          fn: "bankAccount.isValid",
          model: "validate_generic",
          args: [{ bankCode: "246", agency: base.slice(0, 4), account: base.slice(4), digit }],
          input: symbols(base + digit),
          answer: answered
        };
      })
    );
  },
  planted: []
};

const bytes = (value: string): Step[] => [...Buffer.from(value, "utf8")].map((b) => ({ action: "byte", args: [b] }));

/** A payload and its CRC: accepted only with the CRC of the model. */
const checksum = (payload: string): Step[] | undefined =>
  /6304[\dA-Fa-f]{4}$/.test(payload) ? [...bytes(payload.slice(0, -4)), { action: "accepted", args: [parseInt(payload.slice(-4), 16)] }] : undefined;

const pix: Part = {
  calls: (fn) => {
    const payloads = fn("pixPayload.isValid")
      .tests.map((t) => t.args[0])
      .filter((v): v is string => typeof v === "string" && /6304[\dA-F]{4}$/.test(v));
    const [first] = payloads;
    const values = new Set([
      ...payloads,
      // Every single wrong digit of the CRC, and of the text before it.
      ...[...first].flatMap((ch, at) => (/[\dA-F]/.test(ch) && at >= first.length - 4 ? changedAt(first, at, "0123456789ABCDEF") : /[a-z]/.test(ch) ? [first.slice(0, at) + (ch === "x" ? "y" : "x") + first.slice(at + 1)] : []))
    ]);
    const calls: FormalCall[] = [...values].map((value) => ({
      fn: "pixPayload.isValid",
      model: "checksum_trace",
      args: [value],
      input: [],
      answer: (v) => (v === true ? checksum(value) : v === false ? [{ action: "refused", args: [] }] : undefined)
    }));
    for (const t of fn("pixPayload.generate").tests) {
      calls.push({
        fn: "pixPayload.generate",
        model: "checksum_trace",
        args: t.args,
        input: [],
        // Go has no null text: its empty one refuses the parameters.
        answer: (v) => (typeof v === "string" && v ? checksum(v) : v === null || v === "" ? [{ action: "refused", args: [] }] : undefined)
      });
    }
    return calls;
  },
  planted: [
    { name: "accepts any CRC", fn: "pixPayload.isValid", model: "checksum_trace", call: () => true },
    { name: "always writes the same CRC", fn: "pixPayload.generate", model: "checksum_trace", call: () => "0002016304ABCD" }
  ]
};

const IBAN = "BR1500000000000010932840814P2";

/** Boletos, cards, accounts, IBAN and Pix. */
export const FINANCE: FormalDomain[] = [
  domainOf(
    "boleto",
    numbers({ domain: "boleto", model: "validate_bank_line", like: [BANK_LINE, "98800000060114971860168524522114100000018236120"], checks: [32], bases: 3, only: (v) => v.length === 47, generate: { fn: "boleto.generate" } }),
    numbers({ domain: "boleto", model: "validate_barcode", like: [BARCODE, barcodeOf(COLLECTION_10), barcodeOf(COLLECTION_11)], checks: [], only: (v) => v.length === 44 }),
    // The general check digit is at 4 in a bank slip and at 3 in the others.
    numbers({ domain: "boleto", model: "validate_barcode", like: [BARCODE], checks: [4], bases: 6, tested: false }),
    numbers({ domain: "boleto", model: "validate_barcode", like: [barcodeOf(COLLECTION_10), barcodeOf(COLLECTION_11)], checks: [3], bases: 5, tested: false }),
    numbers({ domain: "boleto", model: "validate_collection_line", like: [COLLECTION_10, COLLECTION_11], checks: [47], bases: 5, only: (v) => v.length === 48 }),
    masks({ domain: "boleto", model: "mask_bank_trace", mask: "00000.00000 00000.000000 00000.000000 0 00000000000000", values: [BANK_LINE, ...randomNumbers(46).map((v) => `0${v}`)] }),
    masks({ domain: "boleto", model: "mask_collection_trace", mask: "00000000000-0 00000000000-0 00000000000-0 00000000000-0", values: [COLLECTION_10, ...randomNumbers(47).map((v) => `8${v}`)] }),
    agreement("boleto", "getInfo", [BANK_LINE, BARCODE, COLLECTION_10, COLLECTION_11])
  ),
  domainOf(
    "creditCard",
    ...[19, 18, 17, 16, 15, 14, 13, 12].map((length) =>
      numbers({ domain: "creditCard", model: `validate_${length}`, like: ["4111111111111111111".slice(0, length)], checks: [-1], bases: 3, only: (v) => v.length === length || (length === 12 && v.length < 12) || (length === 19 && v.length > 19) })
    )
  ),
  domainOf(
    "bankAccount",
    bank("001", "validate_001", ["1584002101696", "71380018906270", "713800018906270"]),
    bank("033", "validate_033", ["0189010174179", "3414010920064"]),
    bank("041", "validate_041", ["26643585076706", "12341000000040"]),
    bank("104", "validate_104", ["0647001888888887", "01610000001099906"]),
    bank("237", "validate_237", ["123402380692"]),
    bank("260", "validate_260", ["0001968052036", "0001000000019"], (v) => v.length === 13),
    bank("260", "validate_260_longest", ["000100968052031230", "000100000968052036"], (v) => v.length === 18),
    bank("341", "validate_341", ["2545023661"]),
    bank("399", "validate_399", ["00078538386"]),
    bank("745", "validate_745", ["007500075004658"]),
    bank("246", "validate_generic", ["1234123456782", "1234000000000"], (v) => v.length === 13),
    twoDigits
  ),
  domainOf(
    "iban",
    numbers({ domain: "iban", like: [IBAN, "BR3860701190000010000012345C1", "BR0000000000000000000000000A1"], checks: [2, 3], bases: 3, alphabet: `${DIGITS}ABZ` }),
    masks({ domain: "iban", mask: "0000 0000 0000 0000 0000 0000 0000 0", values: [IBAN, ...randomNumbers(23).map((v) => `BR${v}AZ9Z`)] }),
    agreement("iban", "getInfo")
  ),
  domainOf("pixPayload", pix, agreement("pixPayload", "getInfo")),
  domainOf("pixKey", agreement("pixKey", "getInfo"))
];
