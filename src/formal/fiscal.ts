import { agreement, domainOf, LETTERS, masks, numbers, randomNumbers } from "./builders.js";
import { DIGITS } from "./random.js";
import type { FormalDomain } from "./types.js";

const NFE = "35170458716523000119550010000000121000123458";
/** Every check digit of a key, over random dates and values: not the state, the month or the models. */
const NFE_FREE = [2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
const OTHER_MODELS = [
  "35170458716523000119570010000000121000123455",
  "35170458716523000119580010000000121000123459",
  "35170458716523000119620010000000121000123450",
  "35170458716523000119630010000000121000123453",
  "35170458716523000119640010000000121000123457",
  "35170458716523000119660010000000121000123454",
  "35170458716523000119670010000000128000123455"
];

/** Invoices, products and vehicles. */
export const FISCAL: FormalDomain[] = [
  domainOf(
    "nfeKey",
    numbers({
      domain: "nfeKey",
      like: [NFE, ...OTHER_MODELS],
      free: NFE_FREE,
      checks: [43],
      bases: 2,
      alphabet: `${DIGITS}AZ`,
      // Not in the model: a random code (35 to 42) equal to the number of the document or to a listed value.
      only: (v) => v.length !== 44 || !/^(\d)\1{7}$|^\d*(12345678|23456789|34567890|45678901|56789012|67890123|78901234|89012345|90123456|01234567)$/.test(v.slice(35, 43)) && Number(v.slice(25, 34)) !== Number(v.slice(35, 43))
    }),
    masks({ domain: "nfeKey", mask: Array(11).fill("0000").join(" "), values: [NFE, ...randomNumbers(44)] }),
    agreement("nfeKey", "getInfo")
  ),
  domainOf(
    "nfseKey",
    numbers({
      domain: "nfseKey",
      like: ["35503082258716523000119000000000001226011357924683", "43149021100040364478829000000000105725120484407255", "35503082212ABC34501DE35000000000001226011357924680"],
      // The model reads no NFS prefix.
      only: (v) => !v.startsWith("NFS"),
      free: [2, 3, 4, 5, 6, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 37, 40, 41, 42, 43, 44, 45, 46, 47, 48],
      checks: [49],
      bases: 5,
      alphabet: `${DIGITS}AZ`
    }),
    agreement("nfseKey", "getInfo")
  ),
  domainOf(
    "gtin",
    numbers({ domain: "gtin", like: ["7890000000017", "78912342", "061414112345", "17890000000014"], checks: [-1], bases: 3 }),
    agreement("gtin", "getInfo")
  ),
  domainOf(
    "isbn",
    // Not getInfo: it finds nothing for a valid number of a range not assigned yet.
    numbers({ domain: "isbn", like: ["9788533302273", "9791090636071"], checks: [12], bases: 6 })
  ),
  domainOf(
    "vin",
    numbers({ domain: "vin", like: ["1HGCM82633A004353", "9BWZZZ377VT004251"], checks: [], bases: 6, alphabet: DIGITS + LETTERS, tested: false }),
    numbers({
      domain: "vin",
      model: "validate_check_digit",
      like: ["1HGCM82633A004352", "1M8GDM9AXKP042788"],
      checks: [8],
      bases: 6,
      alphabet: DIGITS + LETTERS,
      tested: false,
      args: (v) => [v, { checkDigit: true }]
    })
  )
];
