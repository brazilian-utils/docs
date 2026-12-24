import type { LanguageAdapter } from "../languages/types.js";
import { checkParam, checkReturn, isUnknown, parseCType, T } from "./ctype.js";
import type { ContractFunction, Issue, NativeSymbol } from "./model.js";
import { OMITTED } from "./values.js";

/**
 * Compare a native symbol to the contract signature ("input API -> output API").
 *
 * The contract is read from the caller's point of view: a call written against the
 * contract (positional args, optional ones may be omitted) must work against the lib,
 * and whatever the lib returns must be something the contract allows.
 */
function checkSignature(fn: ContractFunction, symbol: NativeSymbol, adapter: LanguageAdapter): Issue[] {
  const spread = spreadOptions(fn, symbol, adapter);
  if (!spread) return checkFlat(fn, symbol, adapter);
  const options = fn.params[spread.index];
  const fields = spread.fields.map((name) => {
    const f = options.fields!.find((x) => x.name === name)!;
    return { ...f, name: `${options.name}.${f.name}`, optional: true };
  });
  return [
    { severity: "info", code: "spread-options", message: `takes ${fields.map((f) => f.name).join(", ")} as separate parameters` },
    ...checkFlat({ ...fn, params: [...fn.params.slice(0, spread.index), ...fields] }, symbol, adapter)
  ];
}

/**
 * A lib that takes the fields of the contract's options object as separate parameters (Go and
 * Rust have no options objects; many Python and Ruby APIs use positional or keyword arguments):
 * `isValid(value, { format })` in the contract, `IsValid(plate string, plateType string)` in Go.
 * Returns which contract field each of the lib's trailing parameters stands for (matched by name,
 * then in order), or undefined when the lib takes the object itself or has no such parameters.
 */
export function spreadOptions(fn: ContractFunction, symbol: NativeSymbol, adapter: LanguageAdapter): { index: number; fields: string[] } | undefined {
  const index = fn.params.length - 1;
  const options = fn.params[index];
  if (!options?.fields?.length) return undefined;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  // `stateCode ...string`: the Go way to write a parameter that can be left out.
  const single = (p: NativeSymbol["params"][number]) => {
    const field = options.fields!.find((f) => norm(f.name) === norm(p.name));
    return !p.keyword && field !== undefined && checkParam(parseCType(field.type), adapter.mapType(p.typeNode, "param", symbol)).level !== "error";
  };
  const trailing = symbol.params.filter((p) => !p.rest || single(p)).slice(index);
  if (trailing.length === 0 || trailing.length > options.fields.length) return undefined;
  // A parameter of any type (`cst: obj`) could be the object: its name says it is one of the fields.
  const native = adapter.mapType(trailing[0].typeNode, "param", symbol);
  const isField = norm(trailing[0].name) !== norm(options.name) && options.fields.some((f) => norm(f.name) === norm(trailing[0].name));
  const open = isUnknown(native) || (native.k === "union" ? native.of : [native]).some((t) => t.k === "any");
  // `1 | 2 | Options`: a lib that takes the `1 | 2` alone does not take the object.
  const type = parseCType(options.type);
  const object = (type.k === "union" ? type.of : [type]).find((t) => t.k === "object") ?? type;
  if (!(open && isField) && checkParam(object, native).level !== "error") return undefined;
  const left = options.fields.map((f) => f.name);
  const named = trailing.map((p) => {
    const n = norm(p.name);
    const hit = left.find((f) => n === norm(f));
    if (hit) left.splice(left.indexOf(hit), 1);
    return hit;
  });
  return { index, fields: named.map((f) => f ?? left.shift()!) };
}

/** A contract call as the lib takes it, or why the lib has no way to write it (the case is skipped). */
export interface NativeCall {
  symbol: NativeSymbol;
  args: unknown[];
  unsupported?: string;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Whether a value that is not an object is one the contract lists for the parameter (`1 | 2 | Options`). */
const listed = (type: string, value: unknown) => {
  const t = parseCType(type);
  return (t.k === "union" ? t.of : [t]).some((a) => (a.k === "literal" ? a.value === value : (a.k !== "object" && a.k === typeof value) || (a.k === "integer" && Number.isInteger(value))));
};

/**
 * The contract call `fn(...args)` written for `symbol`: an options object is spread over the
 * lib's parameters (see `spreadOptions`), and a call without options goes to the plain function
 * of a `<Function>WithOptions` pair.
 */
export function nativeCall(fn: ContractFunction, symbol: NativeSymbol, adapter: LanguageAdapter, args: unknown[]): NativeCall {
  const spread = spreadOptions(fn, symbol, adapter);
  const index = fn.params.length - 1;
  const param = fn.params[index];
  const options = args.length > index ? args[index] : undefined;
  // The short form of `1 | 2 | Options` stands for the first field: `generate(2)` is version 2.
  const short = spread && !isObject(options) && listed(param.type, options) ? param.fields![0].name : undefined;
  const given = short !== undefined && spread!.fields.includes(short) ? { [short]: options } : param?.fields?.length && isObject(options) ? options : undefined;
  // Where an option left out is written as null (`None`, `nil`), an explicit null is the same call.
  if (given && (adapter.optionalParams === false || (spread && !adapter.namedArgs))) {
    const field = param.fields!.find((f) => f.optional && given[f.name] === null);
    if (field) return { symbol, args, unsupported: `null for "${field.name}" cannot be told from leaving it out` };
  }
  let native = args;
  if (spread && args.length > index) {
    if (given) {
      const values = spread.fields.map((f) => given[f]);
      while (values.length && values[values.length - 1] === undefined) values.pop();
      native = [...args.slice(0, index), ...values.map((v) => (v === undefined ? (adapter.namedArgs ? OMITTED : null) : v))];
    } else if (options === null || options === undefined) native = args.slice(0, index);
    else {
      return { symbol, args, unsupported: `the options are separate parameters: ${JSON.stringify(options)} cannot take their place` };
    }
  }
  return { symbol: symbol.plain && native.length <= symbol.plain.params.length ? symbol.plain : symbol, args: native };
}

function checkFlat(fn: ContractFunction, symbol: NativeSymbol, adapter: LanguageAdapter): Issue[] {
  const issues: Issue[] = [];
  const positional = symbol.params.filter((p) => !p.rest && !p.keyword);
  const hasRest = symbol.params.some((p) => p.rest && !p.keyword);
  const requiredKeywords = symbol.params.filter((p) => p.keyword && !p.optional && !p.rest);
  const nativeRequired = positional.filter((p) => !p.optional).length;
  const contractRequired = fn.params.filter((p) => !p.optional).length;
  const contractTotal = fn.params.length;
  let unverified = 0;

  if (requiredKeywords.length > 0) {
    issues.push({
      severity: "error",
      code: "required-keyword",
      message: `requires keyword argument(s) ${requiredKeywords.map((p) => p.name).join(", ")} that the contract does not have`
    });
  }
  if (nativeRequired > contractTotal) {
    // Callers following the contract cannot supply these arguments at all.
    issues.push({
      severity: "error",
      code: "arity",
      message: `requires ${nativeRequired} argument(s), contract passes at most ${contractTotal} (${sig(fn)})`
    });
  } else if (!hasRest && positional.length < contractRequired) {
    issues.push({
      severity: "error",
      code: "arity",
      message: `accepts ${positional.length} argument(s), contract requires ${contractRequired} (${sig(fn)})`
    });
  }

  fn.params.forEach((cp, i) => {
    const np = positional[i];
    if (!np) {
      if (cp.optional && !hasRest && positional.length >= contractRequired) {
        issues.push({ severity: "warning", code: "missing-optional-param", message: `does not support optional parameter "${cp.name}"` });
      }
      return;
    }
    if (cp.optional && !np.optional) {
      issues.push({
        severity: adapter.optionalParams === false ? "warning" : "error",
        code: "param-required",
        message: `parameter "${np.name}" (contract "${cp.name}") is required, contract makes it optional`
      });
    }
    const result = checkParam(parseCType(cp.type), adapter.mapType(np.typeNode, "param", symbol));
    if (result.level === "unverified") unverified++;
    else if (result.level !== "ok") {
      issues.push({ severity: result.level, code: "param-type", message: `parameter "${cp.name}": ${result.reason}` });
    }
  });

  const returned = adapter.mapType(symbol.returnsNode, "return", symbol);
  const ret = checkReturn(parseCType(fn.returns), symbol.emptyIsNull ? T.nullable(returned) : returned);
  if (ret.level === "unverified") unverified++;
  else if (ret.level !== "ok") issues.push({ severity: ret.level, code: "return-type", message: `return: ${ret.reason}` });

  if (unverified > 0) {
    issues.push({
      severity: "info",
      code: "unverified-types",
      message: `${unverified} type(s) could not be verified statically (untyped or unmapped native types)`
    });
  }
  return issues;
}

/** `cpf: string, strict?: boolean`: a contract function's parameters as text. */
export const paramList = (params: ContractFunction["params"]) => params.map((p) => `${p.name}${p.optional ? "?" : ""}: ${p.type}`).join(", ");

export function sig(fn: ContractFunction): string {
  return `${fn.flatName}(${paramList(fn.params)}) -> ${fn.returns}`;
}

export function nativeSig(s: NativeSymbol): string {
  const params = s.params
    .map((p) => `${p.rest ? "..." : ""}${p.name}${p.optional ? "?" : ""}${p.type ? `: ${p.type}` : ""}`)
    .join(", ");
  return `${s.name}(${params})${s.returns ? ` -> ${s.returns}` : ""}`;
}

/**
 * Whether a call passing only the contract's required arguments works against `symbol`: the
 * signature errors, if any, all come from optional parameters.
 */
export function requiredParamsCompatible(fn: ContractFunction, symbol: NativeSymbol, adapter: LanguageAdapter): boolean {
  const required = fn.params.filter((p) => !p.optional);
  if (required.length === fn.params.length) return false;
  return !checkSignature({ ...fn, params: required }, symbol, adapter).some((i) => i.severity === "error");
}

/**
 * Pick the overload with the fewest errors, then warnings. When it has a `<Function>WithOptions`
 * pair that fits the contract, that one is the match: it takes the options too.
 */
export function bestOverload(fn: ContractFunction, overloads: NativeSymbol[], adapter: LanguageAdapter) {
  const scored = overloads.map((symbol) => {
    const issues = checkSignature(fn, symbol, adapter);
    const errors = issues.filter((i) => i.severity === "error").length;
    const warnings = issues.filter((i) => i.severity === "warning").length;
    return { symbol, issues, rank: errors * 100 + warnings };
  });
  scored.sort((a, b) => a.rank - b.rank);
  const best = scored[0];
  const pair = best?.symbol.withOptions;
  if (!pair) return best;
  const issues = checkSignature(fn, pair, adapter);
  if (issues.some((i) => i.severity === "error")) return best;
  return { symbol: { ...pair, plain: best.symbol }, issues, rank: issues.filter((i) => i.severity === "warning").length };
}

