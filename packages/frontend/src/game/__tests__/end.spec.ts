import type { GameStatus, ResponseMessage, Round } from '@word-guesser/shared'
import { describe, expect, it } from 'vitest'
import { buildGame } from '@/__tests__/fakeGameServer'
import { endSummary, starsFor } from '../end'

const alice = { userId: 'alice', userName: 'Alice' }
const bob = { userId: 'bob', userName: 'Bob' }

const message = (userId: string, content: string | undefined, date = 0): ResponseMessage => ({
  event: 'PLAY_ROUND',
  gameId: 'g1',
  userId,
  messageId: `m-${userId}-${content}-${date}`,
  content,
  date,
})

const round = (mine: string, theirs: string | undefined, score?: number, date = 0): Round => {
  const messages = [message('alice', mine, date)]
  if (theirs !== undefined) messages.push(message('bob', theirs, date))
  return {
    roundId: 1,
    isComplete: messages.length === 2,
    messages,
    messagesSimilarity:
      score === undefined || messages.length < 2
        ? []
        : [{ sourceId: messages[0].messageId, targetId: messages[1].messageId, score }],
  }
}

const finished = (status: GameStatus, rounds: Round[], startedAt?: number) =>
  buildGame({
    players: [alice, bob],
    rounds,
    settings: { status, duration: 120_000, startedAt },
  })

describe('starsFor', () => {
  it('gives fewer stars as the rounds go by', () => {
    expect(starsFor('win', 1)).toBe(3)
    expect(starsFor('win', 3)).toBe(3)
    expect(starsFor('win', 4)).toBe(2)
    expect(starsFor('win', 6)).toBe(2)
    expect(starsFor('win', 7)).toBe(1)
  })

  it('gives no star for a loss', () => {
    expect(starsFor('loss', 2)).toBe(0)
  })
})

describe('endSummary', () => {
  it('is undefined while the game is being played', () => {
    expect(endSummary(finished('started', []), 'alice')).toBeUndefined()
  })

  it('sums up a win: shared word, stars, time used since the clock started, recap', () => {
    const summary = endSummary(
      finished(
        'win',
        [
          round('mer', 'forêt', 0.22, 1000),
          round('plage', 'sable', 0.51, 21_000),
          round('été', 'été', 1, 46_000),
        ],
        11_000,
      ),
      'alice',
    )

    expect(summary).toMatchObject({
      outcome: 'win',
      sharedWord: 'été',
      stars: 3,
      rounds: 3,
      timeUsed: 35_000,
    })
    expect(summary!.recap).toEqual([
      { myWord: 'mer', partnerWord: 'forêt', level: 'low', degrees: 22 },
      { myWord: 'plage', partnerWord: 'sable', level: 'high', degrees: 51 },
      { myWord: 'été', partnerWord: 'été', level: 'fusion', degrees: 100 },
    ])
  })

  it('takes no time for a win in round 1, before the clock starts', () => {
    expect(endSummary(finished('win', [round('été', 'été', 1)]), 'alice')!.timeUsed).toBe(0)
  })

  it('sums up a loss with the closest pair, leaving out a half-played round', () => {
    const summary = endSummary(
      finished(
        'loss',
        [
          round('mer', 'forêt', 0.22),
          round('plage', 'sable', 0.51),
          round('soleil', 'brrr', undefined),
          round('été', undefined),
        ],
        1,
      ),
      'alice',
    )

    expect(summary).toMatchObject({ outcome: 'loss', stars: 0, rounds: 3, timeUsed: 120_000 })
    expect(summary!.closest).toMatchObject({ myWord: 'plage', partnerWord: 'sable' })
    expect(summary!.recap.map((row) => row.myWord)).toEqual(['mer', 'plage', 'soleil'])
  })
})
