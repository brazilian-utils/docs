import { cnpj } from "./cnpj.js";
import { cpf } from "./cpf.js";
import { currency } from "./currency.js";
import type { FormalDomain } from "./types.js";

/** The domains with a `contract/<domain>/model.spock`. */
export const FORMAL_DOMAINS: FormalDomain[] = [cpf, cnpj, currency];
