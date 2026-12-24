/**
 * Values the contract writes in JSON that JSON itself does not have.
 *
 *   {"$date": "2024-01-02"}   an argument that is a calendar date. Every runner turns it into the
 *                             date type of the language, on that local day.
 *   {"$omitted": true}        not in the contract: an options field a case leaves out, when the lib
 *                             takes the fields as separate parameters (see `nativeArgs`).
 *
 * A date in a result is compared by its calendar day, `YYYY-MM-DD`.
 */
export const OMITTED = { $omitted: true };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Year, month (1 to 12) and day of a `{"$date": …}` argument; undefined for any other value. */
export function dateParts(v: unknown): [number, number, number] | undefined {
  if (!isObject(v) || typeof v.$date !== "string" || Object.keys(v).length !== 1) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.$date);
  if (!m) return undefined;
  const [y, mo, d] = m.slice(1).map(Number);
  const real = new Date(Date.UTC(2000, mo - 1, d));
  real.setUTCFullYear(y, mo - 1, d);
  return real.getUTCMonth() === mo - 1 && real.getUTCDate() === d ? [y, mo, d] : undefined;
}

/** Every key starting with `$` in a contract argument that is not a well-formed `{"$date": …}`. */
export function badTags(v: unknown): string[] {
  if (Array.isArray(v)) return v.flatMap(badTags);
  if (!isObject(v) || dateParts(v)) return [];
  return [...Object.keys(v).filter((k) => k.startsWith("$")).map(() => JSON.stringify(v)), ...Object.values(v).flatMap(badTags)];
}

const TIMESTAMP = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/;

/** A result with its dates (full ISO-8601 timestamps, as the runners encode them) cut to the day. */
export function calendarDates(v: unknown): unknown {
  if (typeof v === "string") return TIMESTAMP.exec(v)?.[1] ?? v;
  if (Array.isArray(v)) return v.map(calendarDates);
  return isObject(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, calendarDates(x)])) : v;
}
