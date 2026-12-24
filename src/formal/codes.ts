import { agreement, answered, domainOf, LETTERS, masks, numbers, randomNumbers, symbolOf, symbols, type Part } from "./builders.js";
import { DIGITS, seeded } from "./random.js";
import type { FormalCall, FormalDomain } from "./types.js";

const ALPHANUMERIC = DIGITS + LETTERS;

// ---------------------------------------------------------------- state registrations

/** A state, numbers of it (the first is changed digit by digit) and where its check digits are. */
const STATES: Array<[state: string, like: string[], checks: number[]]> = [
  ["AC", ["0108368143106"], [11, 12]],
  ["AL", ["248659758", "240000005"], [8]],
  // One of each range.
  ["AP", ["036029572", "030170011", "030190225", "030123459"], [8]],
  ["AM", ["480635234"], [8]],
  // Modulus 10 and 11, of 8 and 9 digits.
  ["BA", ["12345663", "74219145", "100000306", "778514741"], [-2, -1]],
  ["CE", ["853511942"], [8]],
  ["DF", ["0754002000176"], [11, 12]],
  ["ES", ["639191444"], [8]],
  ["GO", ["109161793", "101031051", "110944020", "159876540", "209876549"], [8]],
  ["MA", ["120000040"], [8]],
  ["MG", ["4333908330177"], [11, 12]],
  ["MS", ["280000090", "500000000"], [8]],
  ["MT", ["60474120469", "130000019"], [-1]],
  ["PA", ["150000260", "750000023"], [8]],
  ["PB", ["853512230"], [8]],
  ["PE", ["288625706"], [7, 8]],
  ["PE", ["18100100000049"], [13]],
  ["PI", ["052364534"], [8]],
  ["PR", ["4447953604"], [8, 9]],
  ["RJ", ["62545372"], [7]],
  ["RN", ["2007693232", "203569881"], [-1]],
  ["RO", ["01078042249629"], [13]],
  ["RR", ["240061536"], [8]],
  ["RS", ["0305169149"], [9]],
  ["SC", ["330430572"], [8]],
  ["SE", ["017682606"], [8]],
  ["SP", ["110042490114"], [8, 11]],
  ["SP", ["P011004243002"], [9]],
  ["TO", ["294467696"], [8]],
  ["TO", ["01027737427"], [10]]
];

const COMMON = ["AM", "CE", "ES", "PB", "PI", "SC", "SE"];

const ie = domainOf(
  "ie",
  ...STATES.map(([stateCode, like, checks]) => {
    const part = numbers({
      domain: "ie",
      model: COMMON.includes(stateCode) ? "validate_common" : `validate_${stateCode.toLowerCase()}`,
      like,
      checks,
      bases: checks.length === 1 ? 3 : 1,
      tested: false,
      args: (value) => [{ value, stateCode }]
    });
    return { ...part, planted: part.planted.map((p) => ({ ...p, name: `${p.name}, ${stateCode}` })) };
  })
);
// The states that share a model share its planted mistakes too.
ie.planted = ie.planted.filter((p, i, all) => all.findIndex((q) => q.model === p.model && q.name.slice(0, 7) === p.name.slice(0, 7)) === i);

// ---------------------------------------------------------------- plates and passports

const plate = (model: string, args: (v: string) => unknown[]): Part =>
  numbers({
    domain: "licensePlate",
    model,
    like: ["ABC1234", "ABC1D23"],
    more: ["ABCD123", "AB12345", "1BC1234", "ABC12D4", "ABCDEFG"],
    alphabet: ALPHANUMERIC,
    bases: 5,
    tested: false,
    args,
    generate: { fn: "licensePlate.generate", args: model === "validate_mercosul" ? ["LLLNLNN"] : model === "validate_old" ? ["LLLNNNN"] : [] }
  });

const conversion: Part = {
  calls: () => {
    const random = seeded(7);
    const plates = [...[...DIGITS].map((d) => `ABC1${d}34`), ...Array.from({ length: 20 }, () => random.text(LETTERS, 3) + random.text(DIGITS, 4))];
    return plates.map(
      (value): FormalCall => ({
        fn: "licensePlate.convertToMercosul",
        model: "convert_trace",
        args: [value],
        input: symbols(value),
        answer: (v) => (typeof v === "string" ? [{ action: "converted", args: [[...v].map(symbolOf)] }] : undefined)
      })
    );
  },
  planted: [
    {
      name: "counts the letters from B",
      fn: "licensePlate.convertToMercosul",
      model: "convert_trace",
      call: (v: string) => v.slice(0, 4) + String.fromCharCode(v.charCodeAt(4) + 18) + v.slice(5)
    }
  ]
};

// ---------------------------------------------------------------- phones

const PHONES = {
  mobile: ["11987654321", "5511987654321"],
  landline: ["1130000000", "551130000000"],
  service: ["08001234567", "40041234", "190"]
};

const phone = (fn: string, model: string, like: string[], more: string[], options: unknown[] = []): Part =>
  numbers({
    domain: "phone",
    fn: `phone.${fn}`,
    model,
    like,
    more: [
      ...more,
      // Every area code, and every first digit.
      ...Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0")).flatMap((ddd) => [`${ddd}987654321`, `${ddd}30000000`]),
      ...[...DIGITS].flatMap((d) => [`11${d}87654321`, `11${d}0000000`])
    ],
    bases: 3,
    tested: false,
    args: (v) => [v, ...options]
  });

const everyShortNumber = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, "0"));

// ---------------------------------------------------------------- councils and tax codes

const registration = (council: string, like: string[], more: string[] = []): Part =>
  numbers({
    domain: "registroProfissional",
    model: `validate_${council.toLowerCase()}`,
    like,
    more,
    alphabet: ALPHANUMERIC,
    bases: 3,
    tested: false,
    args: (value) => [{ value, council }]
  });

/** Every pair of letters: 27 are states. */
const pairs = [...LETTERS].flatMap((a) => [...LETTERS].map((b) => a + b));

const cst = (model: string, options: unknown[]): Part =>
  numbers({
    domain: "cst",
    model,
    like: ["110", "00"],
    // Every code, alone and with three origins (9 is none).
    more: everyShortNumber.slice(0, 100).flatMap((n) => [n.slice(1), n, `8${n.slice(1)}`, `9${n.slice(1)}`]),
    tested: false,
    args: (v) => [v, ...options]
  });
/** One digit is padded and none is empty: the model reads only whole codes. */
const wholeCodes = (part: Part): Part => ({ ...part, calls: (fn) => part.calls(fn).filter((c) => c.input.length > 1) });

/** The codes of a table: the mask, and isValid with get. What is in the table is not in a model. */
const table = (domain: string, mask: string): FormalDomain =>
  domainOf(domain, masks({ domain, mask, values: randomNumbers(mask.replace(/[^0]/g, "").length) }), agreement(domain, "get"));

const passports = Array.from({ length: 5 }, (_, i) => `${"ABCDE"[i]}Z${randomNumbers(6)[i]}`);

export const CODES: FormalDomain[] = [
  ie,
  domainOf(
    "licensePlate",
    plate("validate", (v) => [v]),
    plate("validate_old", (v) => [v, { format: "LLLNNNN" }]),
    plate("validate_mercosul", (v) => [v, { format: "LLLNLNN" }]),
    conversion
  ),
  domainOf("passport", numbers({ domain: "passport", like: ["AB123456"], more: [...passports, "ABC12345", "A1234567"], alphabet: ALPHANUMERIC, generate: { fn: "passport.generate" } })),
  domainOf(
    "phone",
    phone("isValidMobile", "validate_mobile", PHONES.mobile, PHONES.landline),
    phone("isValidLandline", "validate_landline", PHONES.landline, PHONES.mobile),
    phone("isValidService", "validate_service", PHONES.service, everyShortNumber),
    phone("isValid", "validate_line", [...PHONES.mobile, ...PHONES.landline], PHONES.service),
    phone("isValid", "one_kind", Object.values(PHONES).flat(), ["100", "103", "188", "190"], [{ accept: ["mobile", "landline", "service"] }])
  ),
  domainOf(
    "registroProfissional",
    registration("OAB", ["123456SP", "12345SP", "1234SP"], pairs.map((uf) => `12345${uf}`)),
    registration("CRM", ["123456SP", "12345SP", "1234SP"]),
    registration("CRP", ["0612345", "24123456", "061234"], everyShortNumber.slice(0, 100).map((region) => `${region.slice(1)}12345`)),
    registration("CRC", ["SP123456O3", "SP123456O3TMG"], pairs.slice(-100).map((uf) => `${uf}123456O3`)),
    registration(
      "CRO",
      ["12345SP", "CROSP12345", "CROSPTPD1234IS", "123SP"],
      ["", "TPD", "TSB", "ASB", "APD", "CLM", "CLF", "LPM", "LPF", "PV", "T", "XX"].flatMap((c) => ["", "IS", "R", "X"].map((suffix) => `CROSP${c}1234${suffix}`))
    )
  ),
  domainOf(
    "cst",
    ...[cst("validate_icms", [{ tax: "icms" }]), cst("validate_ipi", [{ tax: "ipi" }]), cst("validate_pis_cofins", [{ tax: "pis" }]), cst("validate_any", [])].map(wholeCodes)
  ),
  domainOf("csosn", numbers({ domain: "csosn", like: ["101"], more: everyShortNumber.filter((n) => /[0-4]$/.test(n) && n[1] === "0") })),
  domainOf(
    "cep",
    numbers({ domain: "cep", like: ["91906292"], generate: { fn: "cep.generate" } }),
    masks({ domain: "cep", mask: "00000-000", values: randomNumbers(8) })
  ),
  table("cbo", "0000-00"),
  table("cest", "00.000.00"),
  table("cfop", "0.000"),
  table("cnae", "0000-0/00"),
  table("nbs", "0.0000.00.00"),
  table("legalNature", "000-0"),
  domainOf("ncm", masks({ domain: "ncm", mask: "0000.00.00", values: randomNumbers(8) })),
  domainOf("cid10", masks({ domain: "cid10", mask: "000.0", values: randomNumbers(3).map((v, i) => LETTERS[i] + v) }), agreement("cid10", "get")),
  ...["classTrib", "cstIbsCbs", "serviceItem"].map((domain) => domainOf(domain, agreement(domain, "get")))
];
