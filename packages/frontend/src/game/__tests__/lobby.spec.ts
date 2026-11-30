import type { GameStatus } from '@word-guesser/shared'
import { describe, expect, it } from 'vitest'
import { buildGame } from '@/__tests__/fakeGameServer'
import { creatorName, modeLabel, openGamesCountLabel, splitLobbyGames, timeLeft } from '../lobby'

const alice = { userId: 'alice', userName: 'Alice' }
const bob = { userId: 'bob', userName: 'Bob' }
const carol = { userId: 'carol', userName: 'Carol' }

const ids = (games: { gameId: string }[]) => games.map((game) => game.gameId)

describe('splitLobbyGames', () => {
  it('lists the running games I play in as mine', () => {
    const statuses: GameStatus[] = ['opened', 'started', 'win', 'loss']
    const games = statuses.map((status) =>
      buildGame({ gameId: status, settings: { status, createdBy: 'bob' }, players: [bob, alice] }),
    )

    expect(splitLobbyGames(games, 'alice')).toEqual({
      mine: [games[0], games[1]],
      open: [],
    })
  })

  it('counts a game I created as mine, even before I take a seat', () => {
    const game = buildGame({ settings: { createdBy: 'alice' }, players: [] })

    expect(splitLobbyGames([game], 'alice')).toEqual({ mine: [game], open: [] })
  })

  it("offers the other players' games that wait for players", () => {
    const waiting = buildGame({ gameId: 'waiting', settings: { createdBy: 'bob' }, players: [bob] })
    const full = buildGame({
      gameId: 'full',
      settings: { status: 'started', createdBy: 'bob' },
      players: [bob, carol],
    })
    const over = buildGame({
      gameId: 'over',
      settings: { status: 'loss', createdBy: 'bob' },
      players: [bob],
    })

    const { mine, open } = splitLobbyGames([waiting, full, over], 'alice')

    expect(ids(mine)).toEqual([])
    expect(ids(open)).toEqual(['waiting'])
  })
})

describe('timeLeft', () => {
  it('is the whole duration until the timer starts', () => {
    expect(timeLeft(buildGame({ settings: { duration: 120_000 } }), 1_000_000)).toBe(120_000)
  })

  it('counts down from startedAt, and stops at zero', () => {
    const game = buildGame({ settings: { duration: 120_000, startedAt: 1_000 } })

    expect(timeLeft(game, 31_000)).toBe(90_000)
    expect(timeLeft(game, 500_000)).toBe(0)
  })
})

describe('modeLabel', () => {
  it('names the bot level of a Solo game, and the seats of the others', () => {
    expect(modeLabel(buildGame({ settings: { type: 'solo', botLevel: 'hard' } }))).toBe(
      'Contre le bot · difficile',
    )
    expect(modeLabel(buildGame({ settings: { maxPlayers: 4 } }))).toBe('4 joueurs')
  })
})

describe('openGamesCountLabel', () => {
  it('agrees with the count', () => {
    expect(openGamesCountLabel(1)).toBe('1 partie ouverte')
    expect(openGamesCountLabel(3)).toBe('3 parties ouvertes')
  })
})

describe('creatorName', () => {
  it('is the name of the seated creator, if seated', () => {
    expect(creatorName(buildGame({ settings: { createdBy: 'bob' }, players: [alice, bob] }))).toBe(
      'Bob',
    )
    expect(creatorName(buildGame({ settings: { createdBy: 'bob' }, players: [] }))).toBeUndefined()
  })
})
