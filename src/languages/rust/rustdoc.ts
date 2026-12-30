/**
 * Rust public API from rustdoc's JSON output: the compiler's own view of the crate, with
 * macros expanded, `cfg` applied, re-exports and visibility resolved. Needs a nightly
 * toolchain (`-Z unstable-options --output-format json`); the adapter falls back to the
 * source scanner (extract.ts) when none is installed.
 *
 * rustdoc runs on a tiny host crate in the work dir that depends on the lib by path, so
 * nothing (not even Cargo.lock) is written into the lib checkout.
 */
import fs from "node:fs";
import path from "node:path";
import type { NativeSymbol, TypeNode } from "../../core/model.js";
import { run } from "../../core/shell.js";
import type { AdapterContext } from "../types.js";
import { crateInfo } from "./cargo.js";
import type { Structs } from "../shared/structs.js";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Json = any;

export function nightlyToolchain(ctx: AdapterContext): string | undefined {
  const wanted = typeof ctx.lib.options.rustdocToolchain === "string" ? ctx.lib.options.rustdocToolchain : "nightly";
  return run("rustup", ["run", wanted, "rustc", "--version"]).status === 0 ? wanted : undefined;
}

/** Path of a type of the crate itself inside it (`bank::Bank`), by rustdoc id; undefined for any other type. */
type Own = (id: number) => string | undefined;

/** rustdoc JSON type -> the shared structured type tree (types of the crate itself carry `pkg`). */
export function typeNode(t: Json, own: Own = () => undefined): TypeNode {
  const node = (x: Json) => typeNode(x, own);
  if (!t || typeof t !== "object") return { kind: "unknown" };
  if ("primitive" in t) return { kind: "name", name: t.primitive };
  if ("generic" in t) return { kind: "unknown", text: t.generic };
  if ("borrowed_ref" in t) return { kind: "ref", op: t.borrowed_ref.is_mutable ? "&mut" : "&", of: node(t.borrowed_ref.type) };
  if ("raw_pointer" in t) return { kind: "ref", op: "*", of: node(t.raw_pointer.type) };
  if ("slice" in t) return { kind: "list", of: node(t.slice) };
  if ("array" in t) return { kind: "list", of: node(t.array.type) };
  if ("tuple" in t) return t.tuple.length === 0 ? { kind: "name", name: "()" } : { kind: "tuple", of: t.tuple.map(node) };
  if ("resolved_path" in t) return pathNode(t.resolved_path, own);
  if ("impl_trait" in t) {
    const bounds = t.impl_trait.filter((b: Json) => b.trait_bound).map((b: Json) => pathNode(b.trait_bound.trait, own));
    return { kind: "name", name: "impl", args: bounds };
  }
  if ("function_pointer" in t) return { kind: "function" };
  return { kind: "unknown", text: typeText(t) };
}

function pathNode(p: Json, own: Own): TypeNode {
  const args = (p.args?.angle_bracketed?.args ?? []).filter((a: Json) => "type" in a).map((a: Json) => typeNode(a.type, own));
  const pkg = own(p.id);
  return { kind: "name", name: p.path, ...(args.length ? { args } : {}), ...(pkg ? { pkg } : {}) };
}

/** Render a rustdoc JSON type as Rust source, for display and for the generated runner. */
function typeText(t: Json): string {
  if (!t || typeof t !== "object") return "_";
  if ("primitive" in t) return t.primitive;
  if ("generic" in t) return t.generic;
  if ("borrowed_ref" in t) {
    const r = t.borrowed_ref;
    return `&${r.lifetime ? `${r.lifetime} ` : ""}${r.is_mutable ? "mut " : ""}${typeText(r.type)}`;
  }
  if ("raw_pointer" in t) return `*${t.raw_pointer.is_mutable ? "mut" : "const"} ${typeText(t.raw_pointer.type)}`;
  if ("slice" in t) return `[${typeText(t.slice)}]`;
  if ("array" in t) return `[${typeText(t.array.type)}; ${t.array.len}]`;
  if ("tuple" in t) return t.tuple.length === 0 ? "()" : `(${t.tuple.map(typeText).join(", ")})`;
  if ("resolved_path" in t) {
    const p = t.resolved_path;
    const args = p.args?.angle_bracketed?.args ?? [];
    const rendered = args.map((a: Json) => ("type" in a ? typeText(a.type) : "lifetime" in a ? a.lifetime : "_"));
    return rendered.length ? `${p.path}<${rendered.join(", ")}>` : p.path;
  }
  if ("impl_trait" in t) {
    const bounds = t.impl_trait
      .map((b: Json) => b.trait_bound && typeText({ resolved_path: b.trait_bound.trait }))
      .filter(Boolean);
    return `impl ${bounds.join(" + ")}`;
  }
  if ("dyn_trait" in t) return `dyn ${t.dyn_trait.traits.map((x: Json) => typeText({ resolved_path: x.trait })).join(" + ")}`;
  if ("qualified_path" in t) return `${typeText(t.qualified_path.self_type)}::${t.qualified_path.name}`;
  if ("function_pointer" in t) return "fn";
  return "_";
}

export function extractWithRustdoc(ctx: AdapterContext, toolchain: string): NativeSymbol[] {
  const { pkg, lib } = crateInfo(ctx.root);
  const host = path.join(ctx.workDir, "rustdoc-host");
  fs.mkdirSync(path.join(host, "src"), { recursive: true });
  fs.writeFileSync(
    path.join(host, "Cargo.toml"),
    `[package]\nname = "apivalidator_rustdoc_host"\nversion = "0.0.0"\nedition = "2021"\n\n[dependencies]\n${JSON.stringify(pkg)} = { path = ${JSON.stringify(ctx.root)} }\n\n[workspace]\n`
  );
  fs.writeFileSync(path.join(host, "src", "lib.rs"), "");
  const target = path.join(ctx.workDir, "rustdoc-target");
  const r = run("cargo", [`+${toolchain}`, "rustdoc", "-p", pkg, "--lib", "-q", "--", "-Z", "unstable-options", "--output-format", "json"], {
    cwd: host,
    env: { ...process.env, CARGO_TARGET_DIR: target, RUSTDOCFLAGS: "" },
    timeoutMs: 20 * 60 * 1000
  });
  const file = path.join(target, "doc", `${lib}.json`);
  if (r.status !== 0 || !fs.existsSync(file)) throw new Error(`rustdoc failed: ${r.stderr.trim().split("\n").slice(-10).join("\n")}`);
  const doc: Json = JSON.parse(fs.readFileSync(file, "utf8"));
  const index: Record<string, Json> = doc.index;
  const canonical = (id: number): string | undefined => {
    const p: string[] | undefined = doc.paths?.[id]?.path;
    return p ? p.slice(1).join(".") : undefined;
  };

  const own: Own = (id) => (doc.paths?.[id]?.crate_id === 0 ? canonical(id)?.replaceAll(".", "::") : undefined);
  /** The structs of the crate with public named fields only, reachable from a type. */
  const collect = (t: Json, out: Structs) => {
    if (!t || typeof t !== "object") return;
    const p = t.resolved_path;
    const key = p && own(p.id);
    const inner = p && index[String(p.id)]?.inner.struct;
    const ids: number[] | undefined = inner?.kind?.plain && !inner.kind.plain.has_stripped_fields ? inner.kind.plain.fields : undefined;
    if (key && ids && !out[key]) {
      const fields = ids.map((id) => index[String(id)]).filter((f) => f?.inner.struct_field);
      out[key] = {
        fields: fields.map((f) => ({ name: f.name, typeNode: typeNode(f.inner.struct_field, own) })),
        default: inner.impls.some((id: number) => index[String(id)]?.inner.impl?.trait?.path?.split("::").pop() === "Default"),
        lifetimes: inner.generics.params.filter((g: Json) => g.kind.lifetime).length
      };
      for (const f of fields) collect(f.inner.struct_field, out);
      return;
    }
    for (const v of Object.values(t)) collect(v, out);
  };

  const symbols: NativeSymbol[] = [];
  const visited = new Set<string>();
  const emit = (item: Json, publicPath: string[]) => {
    const f = item.inner.function;
    const params = f.sig.inputs.map(([name, ty]: [string, Json]) => ({ name: /^\w+$/.test(name) ? name : "arg", type: typeText(ty), typeNode: typeNode(ty, own) }));
    const structs: Structs = {};
    for (const [, ty] of f.sig.inputs) collect(ty, structs);
    collect(f.sig.output, structs);
    const name = publicPath.join(".");
    const def = canonical(item.id);
    symbols.push({
      name,
      params,
      returns: f.sig.output ? typeText(f.sig.output) : undefined,
      returnsNode: f.sig.output ? typeNode(f.sig.output, own) : undefined,
      deprecated: item.deprecation ? true : undefined,
      aliasOf: def && def !== name ? def : undefined,
      // Paths relative to the lib root, like every other extractor (links, reports).
      location: item.span ? { file: path.isAbsolute(item.span.filename) ? path.relative(ctx.root, item.span.filename) : item.span.filename, line: item.span.begin[0] } : undefined,
      meta: { rustPath: publicPath.join("::"), structs }
    });
  };
  const walk = (moduleItem: Json, prefix: string[]) => {
    const key = `${moduleItem.id}@${prefix.join("::")}`;
    if (visited.has(key)) return;
    visited.add(key);
    for (const id of moduleItem.inner.module.items) {
      const item = index[String(id)];
      if (!item || item.visibility !== "public") continue;
      const kind = Object.keys(item.inner)[0];
      if (kind === "function") emit(item, [...prefix, item.name]);
      else if (kind === "module") walk(item, [...prefix, item.name]);
      else if (kind === "use") {
        const u = item.inner.use;
        const target = u.id != null ? index[String(u.id)] : undefined;
        if (!target) continue; // re-export from another crate
        const tkind = Object.keys(target.inner)[0];
        if (u.is_glob && tkind === "module") {
          walk(target, prefix);
        } else if (tkind === "function") emit(target, [...prefix, u.name]);
        else if (tkind === "module") walk(target, [...prefix, u.name]);
      }
    }
  };
  walk(index[String(doc.root)], []);
  return symbols;
}
