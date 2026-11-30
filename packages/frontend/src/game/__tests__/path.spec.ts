import type { ResponseMessage, Round } from '@word-guesser/shared'
import { describe, expect, it } from 'vitest'
import { buildGame } from '@/__tests__/fakeGameServer'
import { pathRows } from '../path'

const alice = { userId: 'alice', userName: 'Alice' }
const bob = { userId: 'bob', userName: 'Bob' }

const message = (userId: string, content?: string): ResponseMessage => ({
  event: 'PLAY_ROUND',
  gameId: 'g1',
  userId,
  messageId: `m-${userId}-${content}`,
  content,
  date: 0,
})

const round = (roundId: number, messages: ResponseMessage[], score?: number | null): Round => ({
  roundId,
  isComplete: messages.length === 2,
  messages,
  messagesSimilarity:
    score === undefined || messages.length < 2
      ? []
      : [{ sourceId: messages[0].messageId, targetId: messages[1].messageId, score }],
})

const game = (status: 'opened' | 'started' | 'win' | 'loss', rounds: Round[]) =>
  buildGame({ players: [alice, bob], rounds, settings: { status } })

describe('pathRows', () => {
  it('has no row while waiting for a partner', () => {
    expect(pathRows(buildGame({ players: [alice] }), 'alice')).toEqual([])
  })

  it('waits for the first round once the game is played', () => {
    const [row] = pathRows(game('started', []), 'alice')

    expect(row).toMatchObject({ index: 0, isComplete: false, isFusion: false })
    expect(row.me).toMatchObject({ user: alice, played: false })
    expect(row.partner).toMatchObject({ user: bob, played: false })
  })

  it('shows complete rounds with both words and their score, then the next round', () => {
    const rows = pathRows(
      game('started', [round(1, [message('bob', 'forêt'), message('alice', 'mer')], 0.22)]),
      'alice',
    )

    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      isComplete: true,
      me: { word: 'mer', played: true },
      partner: { word: 'forêt', played: true },
      score: 0.22,
    })
    expect(rows[1]).toMatchObject({ index: 1, isComplete: false })
  })

  it('knows the partner played before their word is revealed', () => {
    const rows = pathRows(game('started', [round(1, [message('bob')])]), 'alice')

    expect(rows).toHaveLength(1)
    expect(rows[0].partner).toMatchObject({ played: true, word: undefined })
    expect(rows[0].me.played).toBe(false)
  })

  it('tells an unknown word from a game without semantics', () => {
    const unknown = round(1, [message('alice', 'brrr'), message('bob', 'mer')], null)
    const noSemantics = round(1, [message('alice', 'mer'), message('bob', 'sel')])

    expect(pathRows(game('started', [unknown]), 'alice')[0].score).toBeNull()
    expect(pathRows(game('started', [noSemantics]), 'alice')[0].score).toBeUndefined()
  })

  it('marks the round where both wrote the same word, and adds no row after the game', () => {
    const rows = pathRows(
      game('win', [round(1, [message('alice', 'plage'), message('bob', 'plage')], 1)]),
      'alice',
    )

    expect(rows).toHaveLength(1)
    expect(rows[0].isFusion).toBe(true)
  })
})
