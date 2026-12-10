// How much pressure the timer puts on, from the time left. Fixed thresholds,
// whatever the game duration (see .scratch/game-feel/spec.md).
export type TimerStage = 'calm' | 'warn' | 'danger' | 'hurry'

export const TIMER_THRESHOLDS_MS = { warn: 30_000, danger: 10_000, hurry: 5_000 } as const

export function timerStage(msLeft: number): TimerStage {
  if (msLeft <= TIMER_THRESHOLDS_MS.hurry) return 'hurry'
  if (msLeft <= TIMER_THRESHOLDS_MS.danger) return 'danger'
  if (msLeft <= TIMER_THRESHOLDS_MS.warn) return 'warn'
  return 'calm'
}
