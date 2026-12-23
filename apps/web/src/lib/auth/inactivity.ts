export const INACTIVITY_MS = 30 * 60_000;
export const WARN_AFTER_MS = 29 * 60_000;

/**
 * Informs only: the API stays the authority on when a session ends.
 * Warns from 29 minutes idle and reports 0 left at 30.
 */
export function inactivityWarning(lastActivityMs: number, nowMs: number): { warn: boolean; msLeft: number } {
  const idle = nowMs - lastActivityMs;
  return { warn: idle >= WARN_AFTER_MS, msLeft: Math.max(0, INACTIVITY_MS - idle) };
}
