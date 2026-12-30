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
import { runAsync } from "../src/core/shell.js";
import { agreement, masks, numbers, testedTexts } from "../src/formal/builders.js";
import { cpf } from "../src/formal/cpf.js";
import { FORMAL_DOMAINS } from "../src/formal/registry.js";
import { wordsOf } from "../src/formal/words.js";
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
const failing = async (file: string, domain: string) => (await checkModels(bin!, file, domain)).filter((m) => !m.passed).map((m) => m.model);
/** The calls of a domain that one of its models follows, answered by `call`. */
const answeredBy = (domain: string, model: string, call: (...args: any[]) => unknown, other?: (...args: any[]) => unknown) => {
  const calls = FORMAL_DOMAINS.find((d) => d.domain === domain)!.calls(fn).filter((c) => c.model === model && !c.fn.endsWith(".generate"));
  return followTraces(bin!, modelFile(CONTRACT_DIR, domain), model, calls.flatMap((c) => recordPlanted({ name: "", fn: c.fn, model, call, other }, [c])), path.join(tmp(), "log.jsonl"));
};

describe("formal models", withSpock, () => {
  it("notice a wrong rule", async () => {
    // Remainder 1 must give 0: 11 - 1 is not a digit.
    assert.ok((await failing(mutated("cpf", "if r < 2 { 0 }", "if r < 3 { 0 }"), "cpf")).includes("generate"));
    // The proof, not only the exploration, needs the right sign rule.
    assert.deepEqual(await failing(mutated("currency", "minus: n < 0 && units > 0", "minus: n < 0"), "currency"), ["rounding"]);
  });

  it("notice a bug model that has no bug any more", async () => {
    assert.deepEqual(await failing(mutated("currency", "minus: r.amount < 0", "minus: r.minus"), "currency"), ["bug_minus_zero"]);
  });

  it("a spec that does not compile is an error, not a pass", async () => {
    await assert.rejects(checkModels(bin!, mutated("cpf", "type Rem = 0..=10;", ""), "cpf"), /failed \(exit 150\)/);
  });

  it("notice a modulus that misses typos", async () => {
    // Modulus 97 sees any wrong character of an IBAN. 96 does not.
    assert.deepEqual(await failing(mutated("iban", "else { 10 }) % 97", "else { 10 }) % 96"), "iban"), ["one_wrong_character"]);
  });
});

describe("traces", withSpock, () => {
  const calls = cpf.calls(fn);
  const follow = (recorded: Recorded[], limit?: number) => followTraces(bin!, modelFile(CONTRACT_DIR, "cpf"), "validate", recorded, path.join(tmp(), "log.jsonl"), limit);

  it("finds every divergence, not only the first", async () => {
    const found = await follow(recordPlanted(cpf.planted[0], calls));
    assert.deepEqual(found.map((d) => d.args[0]), [...calls.filter((c) => c.fn === "cpf.isValid" && /^(\d)\1{10}$/.test(String(c.args[0]))).map((c) => c.args[0])]);
    assert.equal(found[0].why, "the model answers false");
  });

  it("an answer the model cannot say, or an error, is a divergence", async () => {
    const call = calls[0];
    const found = await follow([
      { call, answer: { id: "a", ok: true, value: "yes" } },
      { call, answer: { id: "b", ok: false, error: "boom" } }
    ]);
    assert.deepEqual(found.map((d) => d.answer), ['"yes"', "error: boom"]);
  });

  it("a trace Spock cannot read is an error, not a pass", async () => {
    const call = { ...calls[0], input: [{ action: "nothing", args: [] }] };
    await assert.rejects(follow([{ call, answer: { id: "a", ok: true, value: true } }]), /spock trace .* failed/);
  });

  it("the shared models tell right answers from wrong ones", async () => {
    // Known numbers: the rule of the model, against values from outside this repo.
    const valid = new Set(["9780306406157", "4006381333931"]);
    const list = ["9780306406157", "9780306406158", "4006381333931", "4006381333932"];
    const gtin = numbers({ domain: "gtin", model: "validate", like: ["9780306406157"], tested: false, only: (v) => list.includes(v), more: list }).calls(fn);
    const file = modelFile(CONTRACT_DIR, "gtin");
    const say = (answer: (v: string) => boolean) => recordPlanted({ name: "", fn: "gtin.isValid", model: "validate", call: answer }, gtin);
    assert.equal(gtin.length, 4);
    assert.deepEqual(await followTraces(bin!, file, "validate", say((v) => valid.has(v)), path.join(tmp(), "log.jsonl")), []);
    assert.equal((await followTraces(bin!, file, "validate", say((v) => !valid.has(v)), path.join(tmp(), "log.jsonl"))).length, 4);
  });

  it("a business day is not a Saturday, unless the options say so", async () => {
    const saturday = (o?: { includeSaturday?: boolean }) => o?.includeSaturday === true;
    const calls = FORMAL_DOMAINS.find((d) => d.domain === "date")!.calls(fn).filter((c) => c.fn === "date.isBusinessDay" && (c.args[0] as { $date: string }).$date === "2024-01-06");
    const follow = (call: (...args: any[]) => unknown) => followTraces(bin!, modelFile(CONTRACT_DIR, "date"), "business_trace", recordPlanted({ name: "", fn: "date.isBusinessDay", model: "business_trace", call }, calls), path.join(tmp(), "log.jsonl"));
    assert.equal(calls.length, 3);
    assert.deepEqual(await follow((_, o) => saturday(o)), []);
    assert.equal((await follow(() => false)).length, 1);
  });

  it("isValid and getInfo must agree, and an answer that is missing is not agreement", async () => {
    assert.deepEqual(await answeredBy("iban", "agree", () => ({}), () => true), []);
    assert.deepEqual(await answeredBy("iban", "agree", () => null, () => false), []);
    assert.ok((await answeredBy("iban", "agree", () => null, () => true)).length > 0);
    assert.ok((await answeredBy("iban", "agree", () => null, () => undefined)).length > 0);
  });
});

describe("the parts of a domain", () => {
  it("numbers: every check digit, neighbors swapped, other lengths and the texts of the contract", () => {
    const { calls, planted } = numbers({ domain: "cpf", like: ["40364478829"], checks: [9, 10], bases: 1, generate: { fn: "cpf.generate" } });
    const values = calls(fn).filter((c) => c.fn === "cpf.isValid").map((c) => c.args[0] as string);
    assert.equal(new Set(values).size, values.length, "no call twice");
    for (const base of new Set(values.filter((v) => v.length === 11).map((v) => v.slice(0, 9)))) assert.match(base, /^\d{9}$/);
    assert.ok(["", "04364478829", "4036447882", "403644788290", "11111111111"].every((v) => values.includes(v)));
    assert.ok(testedTexts(fn("cpf.isValid")).filter((v) => /^\d*$/.test(v)).every((v) => values.includes(v)));
    assert.equal(calls(fn).filter((c) => c.fn === "cpf.generate").length, 10);
    assert.deepEqual(planted.map((p) => p.call("x")), [true, false]);
  });

  it("numbers: a text the model cannot say has no steps", () => {
    const [call] = numbers({ domain: "cpf", like: ["40364478829"], generate: { fn: "cpf.generate" } }).calls(fn).filter((c) => c.fn === "cpf.generate");
    assert.equal(call.answer("403.644.788-29"), undefined);
    assert.equal(call.answer(null), undefined);
    assert.deepEqual(call.answer("1Z"), [{ action: "symbol", args: [1] }, { action: "symbol", args: [42] }, { action: "answer", args: [true] }]);
  });

  it("masks: format gets the bare value, parse the masked one", () => {
    const [format, parse] = masks({ domain: "cpf", mask: "000.000.000-00", values: ["40364478829"] }).calls(fn);
    assert.deepEqual([format.args, parse.args], [["40364478829"], ["403.644.788-29"]]);
    assert.deepEqual(format.answer("4.3"), [{ action: "formatted", args: [[4, -2, 3]] }]);
    assert.equal(format.answer(null), undefined);
  });

  it("agreement: null is an answer, undefined is not", () => {
    const [call] = agreement("iban", "getInfo", ["x"]).calls(fn);
    assert.equal(call.also?.fn, "iban.isValid");
    assert.deepEqual(call.answer(null, false)?.map((s) => s.args[0]), [false, false]);
    assert.equal(call.answer(undefined, false), undefined);
    assert.equal(call.answer({}, "true"), undefined);
  });

  it("words: read whatever the case and commas, and refuse a word that is not a number word", () => {
    assert.deepEqual(wordsOf("Mil, e cem"), wordsOf("mil e cem"));
    assert.equal(wordsOf("mil e catorze x"), undefined);
  });

  it("runAsync gives the input, and an exit code for a command that is not there", async () => {
    assert.deepEqual(await runAsync("cat", [], { input: "é" }), { status: 0, stdout: "é", stderr: "" });
    assert.equal((await runAsync("no-such-command", [])).status, -1);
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

  it("the second call of a comparison goes to the same library", async () => {
    const symbol = (name: string) => ({ name, kind: "function", params: [{ name: "value", type: "string", optional: false }], returns: "boolean" }) as unknown as NativeSymbol;
    const adapter = { ...getAdapter("typescript"), runner: { requires: [], run: async (_: unknown, calls: RunnerCall[]) => calls.map((c) => ({ id: c.id, ok: true as const, value: c.symbol.name === "isValidIban" ? true : null })) } };
    const lib = { name: "x", adapter, ctx: { lib: { name: "x", bindings: {}, waivers: {}, ignore: [] } }, surface: { symbols: [symbol("isValidIban"), symbol("getIbanInfo")] } } as unknown as DiffLib;
    const r = await recordCalls(contract, lib, agreement("iban", "getInfo").calls(fn));
    assert.ok(r.recorded.length > 0 && r.recorded.every((x) => x.answer.ok && x.answer.value === null && x.other?.ok && x.other.value === true));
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
    const drawn = [{ fn: "boleto.generate", libs: ["go"], answer: "", reason: "random" }];
    assert.equal(compareKnown(drawn, "go", [], [{ call: { fn: "boleto.generate" } }] as Recorded[]).gone.length, 0, "nor has a lucky draw");
  });
});
