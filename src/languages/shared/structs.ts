import type { LibConfig, NativeSymbol, TypeNode } from "../../core/model.js";
import { flat } from "../../core/naming.js";

/**
 * Structs and records of a statically typed lib: the extractors report the fields of each one a
 * function takes or returns (`symbol.meta.structs`), so that a generated runner can write a
 * literal of it from an options object of the contract, and encode a returned one.
 */
export interface StructField {
  name: string;
  typeNode: TypeNode;
}
export interface Struct {
  fields: StructField[];
  /** Rust: implements `Default`, so a literal can leave fields out. */
  default?: boolean;
  /** Rust: number of lifetime parameters. */
  lifetimes?: number;
}
export type Structs = Record<string, Struct>;

export const structsOf = (symbol: NativeSymbol): Structs => (symbol.meta?.structs as Structs | undefined) ?? {};

/**
 * Contract names of fields the lib calls something else, from the lib config:
 * `"options": { "fields": { "BusinessDayOptions.UF": "stateCode" } }`. Ruby has no structs: there
 * the module takes the place of the type (`"DateUtils.date": "targetDate"`).
 *
 * A field that holds the option in another form lists its values:
 * `{ "ConvertToWordsOptions.Feminine": { "gender": { "masculine": false, "feminine": true } } }`.
 */
export type FieldNames = Record<string, string | Record<string, Record<string, unknown>>>;
export const fieldNames = (lib: LibConfig): FieldNames => (lib.options.fields as FieldNames | undefined) ?? {};

/** The contract's name for a field of a struct (its own name, unless the lib config renames it). */
export const contractField = (type: string, field: string, names: FieldNames): string => {
  const name = names[`${type}.${field}`] ?? field;
  return typeof name === "string" ? name : Object.keys(name)[0];
};

/**
 * The struct field each key of an options object goes to. A key without a field, or with a value
 * the field has no form for, is returned in `unknown`: the lib has no such option.
 */
export function matchFields(type: string, struct: Struct, value: Record<string, unknown>, names: FieldNames) {
  const byName = new Map(struct.fields.map((f) => [flat(contractField(type, f.name, names)), f]));
  const given = new Map<string, unknown>();
  const unknown: string[] = [];
  for (const [key, v] of Object.entries(value)) {
    const field = byName.get(flat(key));
    const renamed = field && names[`${type}.${field.name}`];
    const values = typeof renamed === "object" ? Object.values(renamed)[0] : undefined;
    if (!field || (values && !Object.hasOwn(values, String(v)))) unknown.push(key);
    else given.set(field.name, values ? values[String(v)] : v);
  }
  return { given, unknown };
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * A returned value with its struct fields named as in the contract: `type` is the type the value
 * was returned as, `key` the entry of `structs` a named type refers to.
 */
export function renameFields(type: TypeNode | undefined, value: unknown, structs: Structs, names: FieldNames, key: (t: TypeNode & { kind: "name" }) => string | undefined): unknown {
  const walk = (t: TypeNode | undefined, v: unknown): unknown => {
    if (!t || v === null || typeof v !== "object") return v;
    if (t.kind === "ref") return walk(t.of, v);
    if (t.kind === "union") return walk(t.of.find((x) => !(x.kind === "name" && x.name === "null")), v);
    if (t.kind === "list") return Array.isArray(v) ? v.map((x) => walk(t.of, x)) : v;
    // `(T, error)`, `(T, bool)`: the runner returns the T alone.
    if (t.kind === "tuple") return Array.isArray(v) && v.length === t.of.length ? v.map((x, i) => walk(t.of[i], x)) : walk(t.of[0], v);
    if (t.kind !== "name") return v;
    const struct = structs[key(t) ?? ""];
    if (struct && isRecord(v)) {
      const fields = new Map(struct.fields.map((f) => [f.name, f]));
      return Object.fromEntries(Object.entries(v).map(([k, x]) => (fields.has(k) ? [contractField(t.name, k, names), walk(fields.get(k)!.typeNode, x)] : [k, x])));
    }
    // A container (`option`, `list`, `seq`, `array`): its items have the type of the argument.
    if (t.args?.length !== 1) return v;
    return Array.isArray(v) ? v.map((x) => walk(t.args![0], x)) : walk(t.args[0], v);
  };
  return walk(type, value);
}
