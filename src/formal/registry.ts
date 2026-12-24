import { agreement, domainOf } from "./builders.js";
import { cnpj } from "./cnpj.js";
import { CODES } from "./codes.js";
import { cpf } from "./cpf.js";
import { currency } from "./currency.js";
import { date } from "./date.js";
import { DOCUMENTS } from "./documents.js";
import { FINANCE } from "./finance.js";
import { FISCAL } from "./fiscal.js";
import type { FormalDomain } from "./types.js";
import { currencyWords, numberWords } from "./words.js";

/** The domains with a `contract/<domain>/model.spock`. */
export const FORMAL_DOMAINS: FormalDomain[] = [
  domainOf("cpf", cpf, agreement("cpf", "getInfo")),
  domainOf("cnpj", cnpj, agreement("cnpj", "getInfo")),
  ...DOCUMENTS,
  ...FINANCE,
  ...FISCAL,
  ...CODES,
  domainOf("currency", currency, currencyWords),
  domainOf("number", numberWords),
  date
];
