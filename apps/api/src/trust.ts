export const TRUST_MIN = 0;
export const TRUST_MAX = 100;
export const NEW_ACCOUNT_TRUST = 60;
export const LOW_TRUST_THRESHOLD = 70;

export function clampTrust(score: number, delta: number): number {
  return Math.max(TRUST_MIN, Math.min(TRUST_MAX, score + delta));
}
