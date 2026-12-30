import type { ContractFunction } from "../core/model.js";

/** One step of a trace: an action of the model with its arguments, in the JSON `spock trace` reads. */
export interface Step {
  action: string;
  args: unknown[];
}

/**
 * One call to make in every library, and how to write it down as steps of a model.
 *
 * The first steps are the input. The last ones are what the library answered: always the answer
 * that was observed, never the one the model expects, or the comparison would compare the model
 * with itself.
 */
export interface FormalCall {
  /** Contract function id. */
  fn: string;
  /** The model of `contract/<domain>/model.spock` that follows the call. */
  model: string;
  args: unknown[];
  input: Step[];
  /** Another call to make in the same library, when the model compares two answers. */
  also?: { fn: string; args: unknown[] };
  /**
   * The steps for the answer (`other` is the answer of `also`), or undefined when the model has no
   * way to say it (a text with other characters, null).
   */
  answer: (value: unknown, other?: unknown) => Step[] | undefined;
}

/** Wrong implementations, called on every run as if they were libraries. */
export interface PlantedMistake {
  name: string;
  fn: string;
  model: string;
  call: (...args: any[]) => unknown;
  /** The answer to `also`. */
  other?: (...args: any[]) => unknown;
}

/** What a domain needs besides its `model.spock`: the calls to make, and mistakes the models must catch. */
export interface FormalDomain {
  domain: string;
  /** `fn(id)` gives the contract function, for its test cases. The same calls on every run. */
  calls: (fn: (id: string) => ContractFunction) => FormalCall[];
  /** One per model at least. `verify` fails when a model accepts one: a check that cannot fail checks nothing. */
  planted: PlantedMistake[];
}
