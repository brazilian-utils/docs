import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { loadContract } from "../src/core/contract.js";
import type { DiffLib } from "../src/core/differential.js";
import { checkModels, compareKnown, followTraces, loadKnown, modelFile, recordCalls, recordPlanted, spockBin, type Divergence, type Recorded } from "../src/core/formal.js";
import type { NativeSymbol, RunnerCall } from "../src/core/model.js";
import { CONTRACT_DIR } from "../src/core/paths.js";
import { cpf } from "../src/formal/cpf.js";
import { FORMAL_DOMAINS } from "../src/formal/registry.js";
import { getAdapter } from "../src/languages/registry.js";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "formal-"));
const contract = loadContract(CONTRACT_DIR);
const fn = (id: string) => contract.functions.get(id)!;

let bin: string | undefined;
try {
  bin = spockBin();
} catch {
  // Skipped below: `npm ci --prefix tools/spock` installs it, as CI does.
}
const withSpock = { skip: bin ? false : "Spock is not installed" };

/** A model file with one piece of text replaced. */
function mutated(domain: string, from: string, to: string): string {
  const text = fs.readFileSync(modelFile(CONTRACT_DIR, domain), "utf8");
  assert.ok(text.includes(from), `${domain} model has "${from}"`);
  const file = path.join(tmp(), "model.spock");
  fs.writeFileSync(file, text.replace(from, to));
  return file;
}
const failing = (file: string, domain: string) => checkModels(bin!, file, domain).filter((m) => !m.passed).map((m) => m.model);

describe("formal models", withSpock, () => {
  it("notice a wrong rule", () => {
    // Remainder 1 must give 0: 11 - 1 is not a digit.
    assert.ok(failing(mutated("cpf", "if r < 2 { 0 }", "if r < 3 { 0 }"), "cpf").includes("generate"));
    // The proof, not only the exploration, needs the right sign rule.
    assert.deepEqual(failing(mutated("currency", "minus: n < 0 && units > 0", "minus: n < 0"), "currency"), ["rounding"]);
  });

  it("notice a bug model that has no bug any more", () => {
    assert.deepEqual(failing(mutated("currency", "minus: r.amount < 0", "minus: r.minus"), "currency"), ["bug_minus_zero"]);
  });

  it("a spec that does not compile is an error, not a pass", () => {
    assert.throws(() => checkModels(bin!, mutated("cpf", "type Rem = 0..=10;", ""), "cpf"), /failed \(exit 150\)/);
  });
});

describe("traces", withSpock, () => {
  const calls = cpf.calls(fn);
  const follow = (recorded: Recorded[], limit?: number) => followTraces(bin!, modelFile(CONTRACT_DIR, "cpf"), "validate", recorded, path.join(tmp(), "log.jsonl"), limit);

  it("finds every divergence, not only the first", () => {
    const found = follow(recordPlanted(cpf.planted[0], calls));
    assert.deepEqual(found.map((d) => d.args[0]), [...calls.filter((c) => c.fn === "cpf.isValid" && /^(\d)\1{10}$/.test(String(c.args[0]))).map((c) => c.args[0])]);
    assert.equal(found[0].why, "the model answers false");
  });

  it("an answer the model cannot say, or an error, is a divergence", () => {
    const call = calls[0];
    const found = follow([
      { call, answer: { id: "a", ok: true, value: "yes" } },
      { call, answer: { id: "b", ok: false, error: "boom" } }
    ]);
    assert.deepEqual(found.map((d) => d.answer), ['"yes"', "error: boom"]);
  });

  it("a trace Spock cannot read is an error, not a pass", () => {
    const call = { ...calls[0], input: [{ action: "nothing", args: [] }] };
    assert.throws(() => follow([{ call, answer: { id: "a", ok: true, value: true } }]), /spock trace .* failed/);
  });
});

describe("formal domains", () => {
  it("make the same calls on every run", () => {
    const list = () => JSON.stringify(FORMAL_DOMAINS.map((d) => d.calls(fn)));
    assert.equal(list(), list());
  });

  it("call functions of the contract, and plant a mistake for every model they follow", () => {
    for (const d of FORMAL_DOMAINS) {
      for (const c of d.calls(fn)) assert.ok(contract.functions.has(c.fn), c.fn);
      const followed = new Set(d.calls(fn).map((c) => c.model));
      assert.deepEqual([...followed].filter((m) => !d.planted.some((p) => p.model === m)), [], d.domain);
      for (const k of loadKnown(CONTRACT_DIR, d.domain)) assert.ok(contract.functions.has(k.fn) && k.libs.length && k.reason, k.fn);
    }
  });

  it("a call the runner cannot make is counted apart, never as followed", async () => {
    const symbol = (name: string, returns: string) => ({ name, kind: "function", params: name === "generateCpf" ? [] : [{ name: "value", type: "string", optional: false }], returns }) as unknown as NativeSymbol;
    const adapter = {
      ...getAdapter("typescript"),
      runner: {
        requires: [],
        run: async (_: unknown, calls: RunnerCall[]) =>
          // No result at all for the last call: the runner died there.
          calls.slice(0, -1).map((c, i) => (i === 0 ? { id: c.id, ok: false as const, error: "no such type\nstack", unsupported: true } : { id: c.id, ok: true as const, value: true }))
      }
    };
    const lib = { name: "x", adapter, ctx: { lib: { name: "x", bindings: {}, waivers: {}, ignore: [] } }, surface: { symbols: [symbol("isValidCpf", "boolean")] } } as unknown as DiffLib;
    const calls = cpf.calls(fn);
    const valid = calls.filter((c) => c.fn === "cpf.isValid").length;
    const r = await recordCalls(contract, lib, calls);
    assert.deepEqual(r.tally.get("cpf.isValid"), { followed: valid - 2, unsupported: 2, reason: "no such type" });
    assert.equal(r.recorded.length, valid - 2);
    assert.deepEqual(r.missing.sort(), ["cpf.format", "cpf.generate", "cpf.parse"]);
  });

  it("a known divergence covers its answer only, and is reported when gone", () => {
    const known = [{ fn: "currency.format", libs: ["go"], answer: '^"-0,00"$', reason: "sign" }];
    const d = (answer: string): Divergence => ({ fn: "currency.format", model: "m", args: [-0.001], answer, why: "" });
    const recorded = [{ call: { fn: "currency.format" } }] as Recorded[];
    const r = compareKnown(known, "go", [d('"-0,00"'), d('"0,01"')], recorded);
    assert.deepEqual([r.known.length, r.fresh.map((x) => x.answer), r.gone.length], [1, ['"0,01"'], 0]);
    assert.equal(compareKnown(known, "rust", [d('"-0,00"')], recorded).fresh.length, 1);
    assert.equal(compareKnown(known, "go", [], recorded).gone.length, 1);
    assert.equal(compareKnown(known, "go", [], []).gone.length, 0, "a function that was not called has fixed nothing");
  });
});
