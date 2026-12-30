/**
 * Formal models (`contract/<domain>/model.spock`), checked with Spock (https://spock.leostera.dev):
 *
 * Shared modules are in `contract/_models`: a domain gives its rule to them as data.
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
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import type { FormalCall, PlantedMistake, Step } from "../formal/types.js";
import { bindLib } from "./analyze.js";
import type { DiffLib } from "./differential.js";
import type { Contract, RunnerCall, RunnerResult } from "./model.js";
import { CONTRACT_DIR, PACKAGE_ROOT } from "./paths.js";
import { runAsync, type RunResult } from "./shell.js";
import { nativeCall } from "./signature.js";
import { slugOf } from "../../site/src/lib/usage-format.mjs";

const SPOCK_DIR = path.join(PACKAGE_ROOT, "tools", "spock");

/**
 * The Spock pinned in tools/spock. Never another one from PATH: the language still changes between
 * releases. This is the program itself, not the `spock` command of npm, which starts Node.js first:
 * `verify` runs it thousands of times.
 */
export function spockBin(): string {
  const bundled = path.join(SPOCK_DIR, "node_modules", "spock-cli", "bin", "bundled.cjs");
  if (!fs.existsSync(bundled)) throw new Error("Spock is not installed. Run `npm ci --prefix tools/spock` (or `npm run verify`, which does it).");
  return (createRequire(import.meta.url)(bundled) as () => string)();
}

let running = 0;
const waiting: Array<() => void> = [];

/** Run Spock, as many at once as there are processors. */
async function spock(bin: string, args: string[], input?: string): Promise<RunResult> {
  if (running >= os.availableParallelism()) await new Promise<void>((go) => waiting.push(go));
  else running++;
  try {
    return await runAsync(bin, [...args, "--root", CONTRACT_DIR, "--json"], { input });
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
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
export async function checkModels(bin: string, file: string, domain: string): Promise<ModelResult[]> {
  const r = await spock(bin, ["check", file, "--no-cache"]);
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
  /** The answer to `call.also`. */
  other?: RunnerResult;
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

/** `{"D":1}`, `"Comma"` → `1,`, and `[17, -3]` → `A-`: how the models spell a text. */
function plain(v: unknown): unknown {
  if (Array.isArray(v) && v.length && v.every((x) => typeof x === "number" && x >= -16 && x < 80)) return String.fromCharCode(...v.map((x: number) => 48 + x));
  const marks: Record<string, string> = { Dot: ".", Comma: ",", Minus: "-", Dash: "-", Slash: "/" };
  if (!Array.isArray(v) || !v.length || !v.every((x) => (typeof x === "string" && x in marks) || (x && typeof x === "object" && ("D" in x || "C" in x)))) return v;
  return v.map((x) => (typeof x === "string" ? marks[x] : "D" in x ? String(x.D) : String.fromCharCode(48 + x.C))).join("");
}

/** What a library returned; nothing (`None`, `nil`) is null. */
const valueOf = (r: RunnerResult): unknown => (r.ok ? r.value : null);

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

/** A shorter log is read again when a call diverges, and several are read at once. */
const CALLS_PER_LOG = 50;

/**
 * Follow recorded calls with their model. `spock trace` stops at the first step the model does
 * not have, so the calls after that one are followed again, from the start of the model, until
 * the rest of the log is a behavior or `limit` divergences are found. The whole log stays in
 * `logFile`, to replay by hand.
 */
export async function followTraces(bin: string, file: string, model: string, recorded: Recorded[], logFile: string, limit = Infinity): Promise<Divergence[]> {
  const why = new Map<Recorded, string>();
  const calls: Array<{ rec: Recorded; steps: Step[] }> = [];
  for (const rec of recorded) {
    const { answer, other, call } = rec;
    // An error is not an answer the model could have.
    const failed = [answer, other].some((r) => r && !r.ok && !r.absent);
    const steps = failed ? undefined : call.answer(valueOf(answer), other && valueOf(other));
    if (steps) calls.push({ rec, steps: [...call.input, ...steps] });
    else why.set(rec, "the model has no such answer");
  }
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  fs.writeFileSync(logFile, traceLog(calls).text);
  const follow = async (part: typeof calls): Promise<void> => {
    let rest = part;
    while (rest.length && why.size < limit) {
      const { text, owner } = traceLog(rest);
      const r = await spock(bin, ["trace", file, "-", "--model", model], text);
      // 0: a behavior of the model; 14: it diverges at a line. Anything else is not an answer.
      if (r.status === 0) return;
      const report = r.status === 14 ? (JSON.parse(r.stdout) as TraceReport) : undefined;
      const at = report?.outcome.line === undefined ? -1 : (owner[report.outcome.line - 1] ?? -1);
      if (!report || at < 0) throw new Error(`spock trace ${path.relative(process.cwd(), file)} --model ${model} failed (exit ${r.status}):\n${(r.stderr || r.stdout).trim().slice(0, 2000)}`);
      const allowed = report.outcome.misses?.flatMap((m) => m.why.arguments ?? []).map((a) => a.map((x) => JSON.stringify(plain(x))).join(", "));
      why.set(rest[at].rec, allowed?.length ? `the model answers ${[...new Set(allowed)].join(" or ")}` : "not possible in the model");
      rest = rest.slice(at + 1);
    }
  };
  const parts = Array.from({ length: Math.ceil(calls.length / CALLS_PER_LOG) }, (_, i) => calls.slice(i * CALLS_PER_LOG, (i + 1) * CALLS_PER_LOG));
  // With a limit, one after the other: the first mistake is enough.
  if (limit === Infinity) await Promise.all(parts.map(follow));
  else for (const part of parts) await follow(part);
  return recorded
    .filter((rec) => why.has(rec))
    .map((rec) => ({
      fn: rec.call.fn,
      model,
      args: rec.call.args,
      answer: show(rec.answer) + (rec.other ? `, ${rec.call.also!.fn} ${show(rec.other)}` : ""),
      why: why.get(rec)!
    }));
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
  const missing = new Set<string>();
  const refused: RunnerResult[] = [];
  const plan = (id: string, fn: string, args: unknown[]) => {
    const call = nativeCall(contract.functions.get(fn)!, boundById.get(fn)!, lib.adapter, args);
    if (call.unsupported) refused.push({ id, ok: false, error: call.unsupported, unsupported: true });
    else runs.push({ id, symbol: call.symbol, args: call.args });
  };
  calls.forEach((call, i) => {
    if (!boundById.has(call.fn) || (call.also && !boundById.has(call.also.fn))) return void missing.add(call.fn);
    planned.push({ call, id: `v${i}` });
    plan(`v${i}`, call.fn, call.args);
    if (call.also) plan(`w${i}`, call.also.fn, call.also.args);
  });
  const results = new Map([...refused, ...(runs.length ? await lib.adapter.runner!.run(lib.ctx, runs) : [])].map((r) => [r.id, r]));
  const recorded: Recorded[] = [];
  const answerTo = (id: string): RunnerResult => results.get(id) ?? { id, ok: false, error: "no result", unsupported: true };
  for (const { call, id } of planned) {
    const answer = answerTo(id);
    const other = call.also && answerTo(`w${id.slice(1)}`);
    const t = tally.get(call.fn) ?? { followed: 0, unsupported: 0 };
    tally.set(call.fn, t);
    const not = [answer, other].find((r) => r && !r.ok && r.unsupported);
    if (not && !not.ok) {
      t.unsupported++;
      t.reason ??= not.error.split("\n")[0];
    } else {
      t.followed++;
      recorded.push({ call, answer, ...(other && { other }) });
    }
  }
  return { lib: lib.name, tally, missing: [...missing], recorded };
}

/** The wrong implementations of a domain, called like a library. */
export function recordPlanted(planted: PlantedMistake, calls: FormalCall[]): Recorded[] {
  return calls
    .filter((c) => c.fn === planted.fn && c.model === planted.model)
    .map((call, i) => ({
      call,
      answer: { id: `p${i}`, ok: true as const, value: planted.call(...call.args) },
      ...(call.also && { other: { id: `q${i}`, ok: true as const, value: planted.other?.(...call.also.args) } })
    }));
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
  // Only when the function was called: a library that could not run has fixed nothing. A generator
  // draws its answers, so a run without the wrong ones says nothing either.
  const gone = own.filter((k) => !k.fn.endsWith(".generate") && recorded.some((r) => r.call.fn === k.fn) && !found.some((d) => matches(k, d)));
  return { fresh, known, gone };
}
