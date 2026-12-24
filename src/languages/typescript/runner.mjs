// Conformance runner for JavaScript/TypeScript libs. Protocol: src/languages/shared/process-runner.ts
import { pathToFileURL } from "node:url";

// A date is a calendar day here: in UTC, `toISOString` gives back the local day.
process.env.TZ = "UTC";

const MARK = "\u0000JSON\u0000";

/** `{"$date": "2024-01-02"}` (src/core/values.ts) as a Date at noon of that local day. */
function fromJson(value) {
  if (Array.isArray(value)) return value.map(fromJson);
  if (typeof value !== "object" || value === null) return value;
  if (typeof value.$date === "string") {
    const [y, m, d] = value.$date.split("-").map(Number);
    const date = new Date(2000, m - 1, d, 12);
    date.setFullYear(y, m - 1, d);
    return date;
  }
  // Not Object.fromEntries on a spread: a "__proto__" key must stay an own property.
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fromJson(v)]));
}

function toJson(value) {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Map) return Object.fromEntries([...value].map(([k, v]) => [k, toJson(v)]));
  if (value instanceof Set) return [...value].map(toJson);
  if (Array.isArray(value)) return value.map(toJson);
  if (typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toJson(v)]));
  if (typeof value === "function") return "<function>";
  return value;
}

const input = JSON.parse(await new Promise((resolve) => {
  let data = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (c) => (data += c));
  process.stdin.on("end", () => resolve(data));
}));

const mod = await import(pathToFileURL(process.argv[2]).href);
const results = [];
for (const call of input.calls) {
  try {
    let target = mod;
    for (const part of call.symbol.split(".")) target = target?.[part];
    if (typeof target !== "function") {
      results.push({ id: call.id, ok: false, error: `symbol ${call.symbol} not found`, unsupported: true });
      continue;
    }
    const value = await target(...call.args.map(fromJson));
    results.push({ id: call.id, ok: true, value: toJson(value) });
  } catch (e) {
    results.push({ id: call.id, ok: false, error: `${e?.name ?? "Error"}: ${e?.message ?? e}` });
  }
}
process.stdout.write(MARK + JSON.stringify(results));
