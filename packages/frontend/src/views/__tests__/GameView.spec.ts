import type { Game } from '@word-guesser/shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame, fakeGameServer } from '@/__tests__/fakeGameServer'
import { logInAs, renderApp, unmountApp } from '@/__tests__/renderApp'
import router from '@/router'
import { useGamesStore } from '@/stores/useGamesStore'

const alice = { userId: 'alice', userName: 'Alice' }
const bob = { userId: 'bob', userName: 'Bob' }

const playMessage = (userId: string, content: string) => ({
  event: 'PLAY_ROUND' as const,
  gameId: 'g1',
  userId,
  messageId: `m-${userId}`,
  content,
  date: new Date(2026, 0, 1, 9, 5).getTime(),
})

const sameWordRound = {
  roundId: 1,
  isComplete: true,
  messagesSimilarity: [{ sourceId: 'm-alice', targetId: 'm-bob', score: 1 }],
  messages: [playMessage('alice', 'plage'), playMessage('bob', 'plage')],
}

describe('Game page', () => {
  let app: Awaited<ReturnType<typeof renderApp>>
  let startedGame: Game

  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    logInAs('alice', 'Alice')
    startedGame = buildGame({
      gameId: 'g1',
      players: [alice, bob],
      settings: { name: 'Duo', status: 'started' },
    })
  })
  afterEach(() => {
    unmountApp(app)
  })

  it('shows the game, its players and the first round waiting to be played', async () => {
    fakeGameServer.games = [startedGame]

    app = await renderApp('/game/g1')

    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Duo'))
    const header = app.wrapper.find('header')
    expect(header.find('[title="Alice"]').exists()).toBe(true)
    expect(header.find('[title="Bob"]').exists()).toBe(true)
    expect(header.text()).toContain('Round 1')
    expect(app.wrapper.find('[role="status"]').text()).toBe('Bob réfléchit…')
  })

  it('waits for a partner and offers the invitation link', async () => {
    fakeGameServer.games = [buildGame({ gameId: 'g1', players: [alice] })]

    app = await renderApp('/game/g1')

    await vi.waitFor(() => expect(app.wrapper.text()).toContain("En attente d'un partenaire"))
    const link = app.wrapper.find('input[aria-label="Lien d\'invitation"]')
    expect((link.element as HTMLInputElement).value).toContain('/game/g1')
    expect(app.wrapper.find('#word').attributes('disabled')).toBeDefined()
  })

  it('shows the bot of a Solo game with a robot avatar', async () => {
    const bot = { userId: 'bot-1', userName: 'Bot (difficile)', isBot: true }
    fakeGameServer.games = [
      buildGame({
        gameId: 'g1',
        players: [alice, bot],
        settings: { name: 'Me', status: 'started', type: 'solo', botLevel: 'hard' },
      }),
    ]

    app = await renderApp('/game/g1')

    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Bot (difficile)'))
    expect(app.wrapper.find('header [title="Bot (difficile)"] svg').exists()).toBe(true)
    // Already seated at creation: the page does not join again
    expect(fakeGameServer.receivedEvents('JOIN_GAME')).toHaveLength(0)
  })

  it("shows the server's refusal under the input, until the player types", async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    fakeGameServer.games = [startedGame]
    app = await renderApp('/game/g1')
    const { wrapper } = app
    await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(true))

    fakeGameServer.send('ERROR', 'Temps écoulé')

    await vi.waitFor(() => expect(wrapper.find('form [role="alert"]').text()).toBe('Temps écoulé'))
    await wrapper.find('form input').setValue('m')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('joins the game when the player is not in it yet', async () => {
    fakeGameServer.games = [buildGame({ gameId: 'g1', players: [bob] })]

    app = await renderApp('/game/g1')

    await vi.waitFor(() => expect(fakeGameServer.receivedEvents('JOIN_GAME')).not.toHaveLength(0))
    expect(fakeGameServer.receivedEvents('JOIN_GAME')[0].gameId).toBe('g1')
  })

  it('does not send a bet of several words, and says why', async () => {
    fakeGameServer.games = [startedGame]
    app = await renderApp('/game/g1')
    const { wrapper } = app
    await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(true))

    await wrapper.find('form input').setValue('deux mots')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[role="alert"]').text()).toContain('Un seul mot')
    expect(fakeGameServer.receivedEvents('PLAY_ROUND')).toHaveLength(0)

    await wrapper.find('form input').setValue('arc-en-ciel')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it("sends the player's bet, then hides the partner's bet until the round is complete", async () => {
    fakeGameServer.games = [startedGame]
    app = await renderApp('/game/g1')
    const { wrapper } = app
    await vi.waitFor(() => expect(wrapper.find('form').exists()).toBe(true))

    const betInput = wrapper.find('form input')
    await betInput.setValue('apple')
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => expect(fakeGameServer.receivedEvents('PLAY_ROUND')).toHaveLength(1))
    expect(fakeGameServer.receivedEvents('PLAY_ROUND')[0]).toMatchObject({
      gameId: 'g1',
      content: 'apple',
    })
    expect((betInput.element as HTMLInputElement).value).toBe('')

    // Round 1 in progress: Bob has played, Alice not yet.
    fakeGameServer.send('PLAY_ROUND', {
      ...startedGame,
      rounds: [
        {
          roundId: 1,
          isComplete: false,
          messagesSimilarity: [],
          messages: [playMessage('bob', 'pear')],
        },
      ],
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('Bob a joué ✓ À toi !'))
    expect(wrapper.text()).toContain('a joué ✓')
    expect(wrapper.text()).not.toContain('pear')

    // Both played: the round is complete and every bet is revealed.
    fakeGameServer.send('PLAY_ROUND', {
      ...startedGame,
      rounds: [
        {
          roundId: 1,
          isComplete: true,
          messagesSimilarity: [],
          messages: [playMessage('bob', 'pear'), playMessage('alice', 'apple')],
        },
      ],
    })
    await vi.waitFor(() => expect(wrapper.text()).toContain('pear'))
    expect(wrapper.text()).toContain('apple')
  })

  it('plays the fusion when both write the same word, then shows the end screen', async () => {
    fakeGameServer.games = [startedGame]
    app = await renderApp('/game/g1')
    await vi.waitFor(() => expect(app.wrapper.find('form').exists()).toBe(true))

    fakeGameServer.send('PLAY_ROUND', {
      ...startedGame,
      settings: { ...startedGame.settings, status: 'win' },
      rounds: [sameWordRound],
    })

    await vi.waitFor(() => expect(app.wrapper.find('[data-fused]').text()).toContain('plage'))
    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Même mot au round 1'), {
      timeout: 4000,
    })
    expect(app.wrapper.find('[aria-label="3 étoiles sur 3"]').exists()).toBe(true)
    expect(app.wrapper.find('form').exists()).toBe(false)
  })

  it('goes home after the game without deleting it for the other players', async () => {
    fakeGameServer.games = [
      buildGame({
        gameId: 'g1',
        players: [alice, bob],
        rounds: [sameWordRound],
        settings: { name: 'Duo', status: 'win' },
      }),
    ]
    app = await renderApp('/game/g1')
    // Already won when the page loads: the end screen shows at once
    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Même mot au round 1'))

    const goHome = app.wrapper.findAll('a').find((link) => link.text() === "Retour à l'accueil")!
    await goHome.trigger('click')

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'))
    // A last message as a marker: everything sent before it has arrived
    useGamesStore(app.pinia).joinGame('marker')
    await vi.waitFor(() => expect(fakeGameServer.receivedEvents('JOIN_GAME')).not.toHaveLength(0))
    expect(fakeGameServer.receivedEvents('DELETE_GAME')).toEqual([])
  })

  it('leaves ending the game to the server when time runs out', async () => {
    const duration = 120_000
    const almostOver = buildGame({
      gameId: 'g1',
      players: [alice, bob],
      settings: {
        name: 'Duo',
        status: 'started',
        duration,
        startedAt: Date.now() - duration + 1500,
      },
    })
    fakeGameServer.games = [almostOver]
    app = await renderApp('/game/g1')

    // Wait for the countdown to really reach zero (the timer reads 0 before the game loads)
    await vi.waitFor(() => expect(app.wrapper.text()).toContain('00:01'))
    // The timer ticks every second from ~1.5s: it holds exactly 0 after two ticks
    await new Promise((resolve) => setTimeout(resolve, 2200))
    expect(app.wrapper.text()).toContain('00:00')

    fakeGameServer.send('END_GAME', {
      ...almostOver,
      settings: { ...almostOver.settings, status: 'loss' },
    })
    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Pas cette fois'))
    // Checked last, so that a message sent at zero has had time to arrive
    expect(fakeGameServer.receivedEvents('END_GAME')).toEqual([])
  })

  it('tells the player when the game does not exist', async () => {
    app = await renderApp('/game/unknown')

    await vi.waitFor(() => expect(app.wrapper.text()).toContain("Oups, cette partie n'existe pas"))
  })
})
