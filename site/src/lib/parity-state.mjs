// What a library does with a contract function, as one word. The one rule behind every parity view:
// the site's matrix, docs/parity.md and the tables in the README and docs/findings.md.

/**
 * Every state, best first.
 *   ok          exists, and every shared case that could run passes (at least one did)
 *   unverified  exists with the right signature, but no shared case ran: nothing proves it conforms
 *   failing     exists, and at least one shared case fails (known failures included)
 *   signature   exists, but its signature does not match the contract
 *   missing     not in the library, and the library is expected to have it
 *   waived      not in the library on purpose (`waivers` in libs/<lib>.json, with the reason)
 */
export const PARITY_STATES = ['ok', 'unverified', 'failing', 'signature', 'missing', 'waived'];

/** `f`: { status, passed, failed } of a function, as in status.json; nothing at all is `missing`. */
export function parityState(f) {
  if (!f) return 'missing';
  if (f.status !== 'ok') return f.status;
  if (f.failed > 0) return 'failing';
  return f.passed > 0 ? 'ok' : 'unverified';
}

/**
 * A utility in one word, from the states of its functions: the first that applies, so the word
 * never sounds better than the worst function. A waived function does not count as missing.
 */
export function utilityState(states) {
  if (states.every((s) => s === 'missing' || s === 'waived')) return 'none';
  if (states.includes('failing')) return 'failing';
  if (states.includes('missing')) return 'partial';
  return ['signature', 'unverified'].find((s) => states.includes(s)) ?? 'full';
}
