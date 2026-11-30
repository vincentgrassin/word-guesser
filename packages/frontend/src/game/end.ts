import type { Game } from '@word-guesser/shared'
import { heatOf, type HeatLevel } from '@/game/heat'
import { pathRows } from '@/game/path'

export type Outcome = 'win' | 'loss'

// Stars of a won game, from its number of rounds only (time is ignored for now).
// To tune by playing: up to `three` rounds gives 3 stars, up to `two` gives 2, then 1.
export const STAR_ROUNDS = { three: 3, two: 6 } as const

export function starsFor(outcome: Outcome, rounds: number): number {
  if (outcome === 'loss') return 0
  if (rounds <= STAR_ROUNDS.three) return 3
  if (rounds <= STAR_ROUNDS.two) return 2
  return 1
}

export type RecapRow = {
  myWord: string
  partnerWord: string
  level: HeatLevel | 'fusion'
  degrees: number | null
}

export type EndSummary = {
  outcome: Outcome
  stars: number
  rounds: number
  // Time on the clock when the game ended, in ms. The clock starts after round 1.
  timeUsed: number
  sharedWord?: string
  // The hottest revealed round, for a loss: "closest with X and Y"
  closest?: RecapRow
  recap: RecapRow[]
}

export function endSummary(game: Game, userId: string): EndSummary | undefined {
  const { status, startedAt, duration } = game.settings
  if (status !== 'win' && status !== 'loss') return undefined

  // A round left half-played when time runs out is not part of the summary
  const revealed = pathRows(game, userId).filter((row) => row.isComplete)
  const recap: RecapRow[] = revealed.map((row) => {
    const heat = heatOf(row.score)
    return {
      myWord: row.me.word ?? '',
      partnerWord: row.partner?.word ?? '',
      level: row.isFusion ? 'fusion' : heat.level,
      degrees: row.isFusion ? 100 : heat.degrees,
    }
  })

  const lastRound = game.rounds[game.rounds.length - 1]
  const endedAt = Math.max(0, ...(lastRound?.messages.map((m) => m.date) ?? []))
  const timeUsed =
    status === 'loss'
      ? duration
      : startedAt
        ? Math.min(duration, Math.max(0, endedAt - startedAt))
        : 0

  const closest = recap
    .filter((row) => row.degrees !== null)
    .reduce<
      RecapRow | undefined
    >((best, row) => (!best || row.degrees! > best.degrees! ? row : best), undefined)

  return {
    outcome: status,
    stars: starsFor(status, recap.length),
    rounds: recap.length,
    timeUsed,
    sharedWord: status === 'win' ? recap[recap.length - 1]?.myWord : undefined,
    closest,
    recap,
  }
}
