import { agreement, domainOf, masks, numbers, randomNumbers } from "./builders.js";
import type { FormalDomain } from "./types.js";

/** People's and companies' documents, and court cases: contract/{pis,cnh,…}/model.spock. */
export const DOCUMENTS: FormalDomain[] = [
  domainOf(
    "pis",
    numbers({ domain: "pis", like: ["55984775363", "36365790380"], checks: [10], bases: 6, generate: { fn: "pis.generate" } }),
    // Valid ones: several libraries write no mask in others.
    masks({ domain: "pis", mask: "000.00000.00-0", values: ["55984775363", "36365790380", "73532010294", "12056412847", "12056874107", "12012132660", "12070414690"] })
  ),
  domainOf(
    "cnh",
    // 00000000119 and 00000009309 have a first remainder of 10, the case with a second rule.
    numbers({ domain: "cnh", like: ["73918433737", "00000000119", "00000009309"], checks: [9, 10], bases: 1, generate: { fn: "cnh.generate" } }),
    masks({ domain: "cnh", mask: "000000000-00", values: randomNumbers(11) })
  ),
  domainOf("renavam", numbers({ domain: "renavam", like: ["72028649661", "639884962"], checks: [-1], bases: 6, generate: { fn: "renavam.generate" } })),
  domainOf(
    "voterId",
    ...[8, 7, 6, 5, 4, 3, 2, 1].map((sequence) =>
      numbers({
        domain: "voterId",
        model: `validate_${sequence + 4}`,
        // Two states with the usual rule, and SP and MG with theirs. For the shorter ones, SP or another.
        like: (sequence === 8 ? ["2801", "0671", "0191", "0205"] : [sequence % 2 ? "0191" : "2801"]).map((end) => "65268890".slice(0, sequence) + end),
        free: Array.from({ length: sequence }, (_, i) => i),
        checks: [-2, -1],
        bases: 1,
        // Shorter than all, and longer than all, in the models at the ends.
        only: (v) => v.length === sequence + 4 || (sequence === 1 && v.length < 5) || (sequence === 8 && v.length > 12),
        generate: sequence === 8 ? { fn: "voterId.generate" } : undefined
      })
    ),
    masks({ domain: "voterId", mask: "0000 0000 00 00", values: ["652688902801", "051401322801", "859962902836", "102385010671", "123456780396"] }),
    agreement("voterId", "getInfo")
  ),
  domainOf(
    "cns",
    // Definitive, definitive with the suffix 001, and provisional.
    numbers({ domain: "cns", like: ["123456789010000", "100000000060018", "898000000043208"], checks: [-1], bases: 6 }),
    masks({ domain: "cns", mask: "000 0000 0000 0000", values: randomNumbers(15) })
  ),
  ...["cei", "cno"].map((domain) =>
    domainOf(
      domain,
      numbers({ domain, like: ["277297118187", "000000336854"], checks: [11], bases: 6 }),
      masks({ domain, mask: "00.000.00000/00", values: randomNumbers(12) })
    )
  ),
  domainOf(
    "caepf",
    numbers({ domain: "caepf", like: ["29311861000184", "41142260000101"], checks: [12, 13], bases: 2 }),
    masks({ domain: "caepf", mask: "000.000.000/000-00", values: randomNumbers(14) })
  ),
  domainOf(
    "suframa",
    numbers({ domain: "suframa", like: ["205678106", "10001018"], checks: [-1], bases: 6, generate: { fn: "suframa.generate" } }),
    masks({ domain: "suframa", mask: "00.0000.000", values: randomNumbers(9) })
  ),
  domainOf(
    "certidao",
    numbers({ domain: "certidao", like: ["10453901552013100012021000012321", "09400301552011100110002005191743"], checks: [30, 31], bases: 1 }),
    masks({ domain: "certidao", mask: "000000 00 00 0000 0 00000 000 0000000 00", values: randomNumbers(32) }),
    agreement("certidao", "getInfo")
  ),
  domainOf(
    "legalProcess",
    numbers({
      domain: "legalProcess",
      like: ["00020802520125150049", "00001008520081000000", "16669239820269264931"],
      checks: [7, 8],
      bases: 1,
      generate: { fn: "legalProcess.generate" }
    }),
    masks({ domain: "legalProcess", mask: "0000000-00.0000.0.00.0000", values: randomNumbers(20) }),
    agreement("legalProcess", "getInfo")
  )
];
