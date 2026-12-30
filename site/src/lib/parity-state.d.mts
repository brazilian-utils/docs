// Types for parity-state.mjs (plain ESM so the validator, the site and its scripts share it).
export type ParityState = 'ok' | 'unverified' | 'failing' | 'signature' | 'missing' | 'waived';
export const PARITY_STATES: readonly ParityState[];
export function parityState(f?: { status: string; passed: number; failed: number }): ParityState;
export function utilityState(states: readonly string[]): 'none' | 'failing' | 'partial' | 'signature' | 'unverified' | 'full';
