/**
 * Formal models (`contract/<domain>/model.spock`), checked with Spock (https://spock.leostera.dev):
 *
 *   - `checkModels`: the models themselves. Spock explores every state of each, or proves it by
 *     induction, and compares the outcome with what the model says to expect.
 *   - `followTraces`: the libraries. Each call and its answer become steps of a model, and
 *     `spock trace` names the first step no behavior of the model has. This covers the calls
 *     that were made, not every input: only the models are proved.
 *
 * See site/content/docs/contributing/formal-models.mdx.
 */
import fs from "node:fs";
import path from "node:path";
import type { FormalCall, FormalDomain, Step } from "../formal/types.js";
import { bindLib } from "./analyze.js";
import type { DiffLib } from "./differential.js";
import type { Contract, RunnerCall, RunnerResult } from "./model.js";
import { PACKAGE_ROOT } from "./paths.js";
import { run } from "./shell.js";
import { nativeCall } from "./signature.js";
import { slugOf } from "../../site/src/lib/usage-format.mjs";

const SPOCK_DIR = path.join(PACKAGE_ROOT, "tools", "spock");

/** The Spock pinned in tools/spock. Never another one from PATH: the language still changes between releases. */
export function spockBin(): string {
  const bin = path.join(SPOCK_DIR, "node_modules", ".bin", "spock");
  if (!fs.existsSync(bin)) throw new Error("Spock is not installed. Run `npm ci --prefix tools/spock` (or `npm run verify`, which does it).");
  return bin;
}

export const modelFile = (contractDir: string, domain: string) => path.join(contractDir, slugOf(domain), "model.spock");

export interface ModelResult {
  domain: string;
  model: string;
  passed: boolean;
  /** `proved` (by induction, with no bound), `ok` (every state explored), `invariant`, `error`… */
  outcome: string;
  /** What the model says the outcome must be (`ok`, or the invariant a wrong design breaks). */
  expected: string;
  states?: number;
  obligations?: number;
  /** The inputs of the shortest run that breaks the invariant. */
  counterexample?: string;
}

interface CheckReport {
  model: string;
  outcome: { kind: string; name?: string; message?: string };
  expected: string;
  passed: boolean;
  distinct?: number;
  obligations?: number;
  trace?: Array<{ action: string | null; args: unknown[] }>;
}

/** Check every model of a file. Throws when Spock cannot (a spec that does not compile, no reports). */
export function checkModels(bin: string, file: string, domain: string): ModelResult[] {
  const r = run(bin, ["check", file, "--json", "--no-cache"]);
  const reports = r.stdout.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l) as CheckReport);
  // 0: as expected; 1: a model did not do what it says. Anything else is not an answer.
  if (![0, 1].includes(r.status) || reports.length === 0) {
    throw new Error(`spock check ${path.relative(process.cwd(), file)} failed (exit ${r.status}):\n${(r.stderr || r.stdout).trim()}`);
  }
  const results = reports.map((m) => ({
    domain,
    model: m.model,
    passed: m.passed,
    outcome: m.outcome.name ? `${m.outcome.kind}(${m.outcome.name})` : m.outcome.kind,
    expected: m.expected,
    states: m.distinct,
    obligations: m.obligations,
    counterexample: m.trace?.length ? m.trace.slice(1).map((s) => `${(s.action ?? "").split("::").pop()}(${s.args.map((a) => JSON.stringify(a)).join(", ")})`).join(" ") : undefined
  }));
  if (r.status === 1 && results.every((m) => m.passed)) throw new Error(`spock check ${file} exited 1 but reported no failure`);
  return results;
}

// ---------------------------------------------------------------------------
// Traces of the libraries
// ---------------------------------------------------------------------------

export interface Recorded {
  call: FormalCall;
  answer: RunnerResult;
}

export interface Divergence {
  fn: string;
  model: string;
  args: unknown[];
  /** What the library answered. */
  answer: string;
  /** Why no behavior of the model has it. */
  why: string;
}

interface TraceReport {
  outcome: {
    kind: string;
    line?: number;
    message?: string;
    name?: string;
    misses?: Array<{ why: { kind: string; arguments?: unknown[][] } }>;
  };
}

/** `{"D":1}`, `"Comma"` → `1,`: how the models spell a text. */
function plain(v: unknown): unknown {
  const marks: Record<string, string> = { Dot: ".", Comma: ",", Minus: "-", Dash: "-", Slash: "/" };
  if (!Array.isArray(v) || !v.length || !v.every((x) => (typeof x === "string" && x in marks) || (x && typeof x === "object" && ("D" in x || "C" in x)))) return v;
  return v.map((x) => (typeof x === "string" ? marks[x] : "D" in x ? String(x.D) : String.fromCharCode(48 + x.C))).join("");
}

const show = (r: RunnerResult) => (r.ok ? JSON.stringify(r.value) : r.absent ? "null" : `error: ${r.error}`);

/** Lines of a log and the call each one belongs to. The model goes back to its start after an answer. */
export function traceLog(calls: Array<{ steps: Step[] }>): { text: string; owner: number[] } {
  const lines = ['{"state":{}}'];
  const owner = [-1];
  calls.forEach((c, i) => {
    for (const s of c.steps) {
      lines.push(JSON.stringify(s));
      owner.push(i);
    }
  });
  return { text: `${lines.join("\n")}\n`, owner };
}

/**
 * Follow recorded calls with their model. `spock trace` stops at the first step the model does
 * not have, so the calls after that one are followed again, from the start of the model, until
 * the rest of the log is a behavior or `limit` divergences are found. The whole log stays in
 * `logFile`, to replay by hand.
 */
export function followTraces(bin: string, file: string, model: string, recorded: Recorded[], logFile: string, limit = Infinity): Divergence[] {
  const divergences: Divergence[] = [];
  let calls: Array<{ rec: Recorded; steps: Step[] }> = [];
  const diverge = (rec: Recorded, why: string) => divergences.push({ fn: rec.call.fn, model, args: rec.call.args, answer: show(rec.answer), why });
  for (const rec of recorded) {
    const { answer, call } = rec;
    const steps = answer.ok ? call.answer(answer.value) : answer.absent ? call.answer(null) : undefined;
    if (steps) calls.push({ rec, steps: [...call.input, ...steps] });
    else diverge(rec, "the model has no such answer");
  }
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.writeFileSync(logFile, traceLog(calls).text);
  while (calls.length && divergences.length < limit) {
    const { text, owner } = traceLog(calls);
    const r = run(bin, ["trace", file, "-", "--model", model, "--json"], { input: text });
    // 0: a behavior of the model; 14: it diverges at a line. Anything else is not an answer.
    if (r.status === 0) break;
    const report = r.status === 14 ? (JSON.parse(r.stdout) as TraceReport) : undefined;
    const at = report?.outcome.line === undefined ? -1 : (owner[report.outcome.line - 1] ?? -1);
    if (!report || at < 0) throw new Error(`spock trace ${path.relative(process.cwd(), file)} --model ${model} failed (exit ${r.status}):\n${(r.stderr || r.stdout).trim().slice(0, 2000)}`);
    const allowed = report.outcome.misses?.flatMap((m) => m.why.arguments ?? []).map((a) => a.map((x) => JSON.stringify(plain(x))).join(", "));
    diverge(calls[at].rec, allowed?.length ? `the model answers ${[...new Set(allowed)].join(" or ")}` : "not possible in the model");
    calls = calls.slice(at + 1);
  }
  return divergences;
}

export interface FnTally {
  followed: number;
  /** Calls the runner of the language cannot express, with the first reason. */
  unsupported: number;
  reason?: string;
}

export interface LibTraces {
  lib: string;
  /** Per contract function, for the functions the library has. */
  tally: Map<string, FnTally>;
  missing: string[];
  recorded: Recorded[];
}

/** Make the calls in one library, in one run of its runner. */
export async function recordCalls(contract: Contract, lib: DiffLib, calls: FormalCall[]): Promise<LibTraces> {
  const { boundById } = bindLib(contract, lib.adapter, lib.ctx.lib, lib.surface);
  const tally = new Map<string, FnTally>();
  const planned: Array<{ call: FormalCall; id: string }> = [];
  const runs: RunnerCall[] = [];
  const refused: RunnerResult[] = [];
  const missing = new Set<string>();
  calls.forEach((call, i) => {
    const symbol = boundById.get(call.fn);
    if (!symbol) return void missing.add(call.fn);
    const id = `v${i}`;
    planned.push({ call, id });
    const native = nativeCall(contract.functions.get(call.fn)!, symbol, lib.adapter, call.args);
    if (native.unsupported) refused.push({ id, ok: false, error: native.unsupported, unsupported: true });
    else runs.push({ id, symbol: native.symbol, args: native.args });
  });
  const results = new Map([...refused, ...(runs.length ? await lib.adapter.runner!.run(lib.ctx, runs) : [])].map((r) => [r.id, r]));
  const recorded: Recorded[] = [];
  for (const { call, id } of planned) {
    const answer = results.get(id) ?? { id, ok: false as const, error: "no result", unsupported: true };
    const t = tally.get(call.fn) ?? { followed: 0, unsupported: 0 };
    tally.set(call.fn, t);
    if (!answer.ok && answer.unsupported) {
      t.unsupported++;
      t.reason ??= answer.error.split("\n")[0];
    } else {
      t.followed++;
      recorded.push({ call, answer });
    }
  }
  return { lib: lib.name, tally, missing: [...missing], recorded };
}

/** The wrong implementations of a domain, called like a library. */
export function recordPlanted(planted: FormalDomain["planted"][number], calls: FormalCall[]): Recorded[] {
  return calls
    .filter((c) => c.fn === planted.fn && c.model === planted.model)
    .map((call, i) => ({ call, answer: { id: `p${i}`, ok: true as const, value: planted.call(...call.args) } }));
}

// ---------------------------------------------------------------------------
// Known divergences
// ---------------------------------------------------------------------------

/** An entry of `contract/<domain>/known-divergences.json`: a wrong or undecided answer libraries give today. */
export interface KnownDivergence {
  fn: string;
  /** Short names (`go`). */
  libs: string[];
  /** Regular expression on the JSON of the arguments (default: any call). */
  calls?: string;
  /** Regular expression on the JSON of the answer: another wrong answer to the same call is new. */
  answer: string;
  /** Why it is there, and what would settle it. */
  reason: string;
}

export function loadKnown(contractDir: string, domain: string): KnownDivergence[] {
  const file = path.join(contractDir, slugOf(domain), "known-divergences.json");
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as KnownDivergence[]) : [];
}

/** Split a library's divergences into new and known ones, and list the entries it no longer needs. */
export function compareKnown(entries: KnownDivergence[], lib: string, found: Divergence[], recorded: Recorded[]) {
  const own = entries.filter((k) => k.libs.includes(lib));
  const matches = (k: KnownDivergence, d: Divergence) => k.fn === d.fn && new RegExp(k.calls ?? "").test(JSON.stringify(d.args)) && new RegExp(k.answer).test(d.answer);
  const known: Array<Divergence & { reason: string }> = [];
  const fresh: Divergence[] = [];
  for (const d of found) {
    const entry = own.find((k) => matches(k, d));
    if (entry) known.push({ ...d, reason: entry.reason });
    else fresh.push(d);
  }
  // Only when the function was called: a library that could not run has fixed nothing.
  const gone = own.filter((k) => recorded.some((r) => r.call.fn === k.fn) && !found.some((d) => matches(k, d)));
  return { fresh, known, gone };
}
