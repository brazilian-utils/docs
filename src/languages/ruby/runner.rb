# Conformance runner for Ruby libs. Protocol: src/languages/shared/process-runner.ts
# usage: ruby runner.rb <repo_root> <entry> [namespace]   (calls JSON on stdin)
require "date"
require "timeout"
require_relative "loader"

root, entry, namespace = ARGV
input = JSON.parse($stdin.read)
roots, _warnings = ApiValidatorLoader.load(root, entry, namespace)

def resolve(roots, symbol)
  *path, meth = symbol.split(".")
  base = roots.size == 1 ? roots.first : Object
  owner = path.reduce(base) { |m, c| m.const_get(c, false) }
  [owner, meth]
end

def omitted?(value) = value == { "$omitted" => true }
def date?(value) = value.is_a?(Hash) && value.keys == ["$date"]

# An argument of the contract as a Ruby caller writes it: `{"$date": "2024-01-02"}`
# (src/core/values.ts) is a Date, and the keys of an options object are symbols.
def from_json(value)
  return nil if omitted?(value)
  return Date.iso8601(value["$date"]) if date?(value)
  return value.map { |x| from_json(x) } if value.is_a?(Array)
  return value.flat_map { |k, x| option_names(k).map { |name| [name, from_json(x)] } }.to_h if value.is_a?(Hash)
  value
end

# Names an option may have in the lib: `reference_date`, `referenceDate` (some functions read the
# contract's spelling), and the one the lib config gives for the module (`options.fields`,
# `"DateUtils.date": "targetDate"`). A lib ignores a key it does not know, so they all go.
def option_names(key)
  [key.gsub(/([a-z0-9])([A-Z])/, '\1_\2').downcase.to_sym, key.to_sym, *$renamed.fetch(key, [])].uniq
end

# Contract option -> names in `mod`, from the lib config.
def renamed_in(mod, fields)
  fields.each_with_object({}) do |(native, contract), out|
    owner, _, name = native.rpartition(".")
    (out[contract] ||= []) << name.to_sym if owner == mod
  end
end

# Split JSON args into positional and keyword arguments for `method`: when it takes keyword
# parameters, a last argument that is an object is the keywords, and arguments past the
# positional parameters go to the keywords in order (an options object already spread).
# Returns nil when the method cannot take such a call (wrong arity, missing required keyword).
def fit_args(method, args)
  params = method.parameters
  kwargs = {}
  if params.any? { |kind, _| %i[key keyreq keyrest].include?(kind) }
    slots = params.count { |kind, _| %i[req opt].include?(kind) }
    names = params.select { |kind, _| %i[key keyreq].include?(kind) }.map(&:last)
    if args.last.is_a?(Hash) && !omitted?(args.last) && !date?(args.last)
      kwargs = args.last.to_h { |k, v| [option_names(k).find { |n| names.include?(n) } || option_names(k).first, from_json(v)] }
      args = args[0...-1]
    elsif args.size > slots && args.size <= slots + names.size && params.none? { |kind, _| kind == :rest }
      kwargs = names.zip(args.drop(slots)).first(args.size - slots).reject { |_, v| omitted?(v) }.to_h { |k, v| [k, from_json(v)] }
      args = args.first(slots)
    end
  end
  args = args.map { |a| from_json(a) }
  req = params.count { |kind, _| kind == :req }
  opt = params.count { |kind, _| kind == :opt }
  rest = params.any? { |kind, _| kind == :rest }
  return nil if args.size < req || (!rest && args.size > req + opt)
  keyreq = params.select { |kind, _| kind == :keyreq }.map(&:last)
  return nil unless (keyreq - kwargs.keys).empty?
  unless params.any? { |kind, _| kind == :keyrest }
    known = params.select { |kind, _| %i[key keyreq].include?(kind) }.map(&:last)
    return nil unless (kwargs.keys - known).empty?
  end
  [args, kwargs]
end

CALL_SECONDS = 5
fields = JSON.parse(ENV.fetch("DOCS_FIELDS", "{}"))
results = input["calls"].map do |call|
  $renamed = renamed_in(call["symbol"].rpartition(".").first, fields)
  begin
    owner, meth = resolve(roots, call["symbol"])
    method = owner.method(meth)
  rescue StandardError => e
    next { id: call["id"], ok: false, error: "cannot load #{call['symbol']}: #{e.message}", unsupported: true }
  end
  # A call the signature cannot take is "unsupported" (like the typed runners), not a failure.
  fitted = fit_args(method, call["args"])
  unless fitted
    next { id: call["id"], ok: false, error: "cannot call #{call['symbol']} with #{call['args'].size} argument(s) (#{method.parameters.map { |k, n| "#{k} #{n}" }.join(', ')})", unsupported: true }
  end
  args, kwargs = fitted
  begin
    # A call that never ends is a failure of that case, not of the whole run.
    value = Timeout.timeout(CALL_SECONDS) { kwargs.empty? ? owner.public_send(meth, *args) : owner.public_send(meth, *args, **kwargs) }
    { id: call["id"], ok: true, value: ApiValidatorLoader.to_json_value(value) }
  rescue StandardError => e
    { id: call["id"], ok: false, error: "#{e.class}: #{e.message}" }
  end
end
$stdout.write(ApiValidatorLoader::MARK + JSON.generate(results))
