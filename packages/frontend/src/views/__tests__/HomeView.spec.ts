import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame, fakeGameServer } from '@/__tests__/fakeGameServer'
import { logInAs, renderApp, tokenOf, unmountApp } from '@/__tests__/renderApp'
import router from '@/router'
import type { VueWrapper } from '@vue/test-utils'

const buttonNamed = (wrapper: VueWrapper, name: string) =>
  wrapper.findAll('button').find((button) => button.text() === name)!

describe('Home page', () => {
  let app: Awaited<ReturnType<typeof renderApp>>

  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
  })
  afterEach(() => {
    unmountApp(app)
  })

  it('connects as the remembered user and offers the games waiting for players', async () => {
    logInAs('alice', 'Alice')
    fakeGameServer.games = [
      buildGame({
        settings: { name: 'Duo', createdBy: 'bob' },
        players: [{ userId: 'bob', userName: 'Bob' }],
      }),
    ]

    app = await renderApp('/')

    expect(fakeGameServer.connections).toEqual([
      { userId: 'alice', userName: 'Alice', token: tokenOf('alice') },
    ])
    await vi.waitFor(() => expect(app.wrapper.find('#open-games').text()).toContain('Duo'))
    const openGames = app.wrapper.find('#open-games')
    expect(openGames.text()).toContain('1 partie ouverte')
    expect(openGames.text()).toContain('Créée par Bob')
    expect(openGames.text()).toContain('1 / 2 joueurs')
    expect(openGames.text()).toContain('2 min de jeu')
    expect(openGames.find('a[href="/game/g1"]').text()).toBe('Rejoindre')
  })

  it('lists my running games apart, and hides the finished ones', async () => {
    logInAs('alice', 'Alice')
    const alice = { userId: 'alice', userName: 'Alice' }
    fakeGameServer.games = [
      buildGame({
        gameId: 'mine',
        settings: { name: 'Contre le bot', type: 'solo', botLevel: 'easy', status: 'started' },
        players: [alice, { userId: 'bot', userName: 'Bot (facile)', isBot: true }],
      }),
      buildGame({
        gameId: 'over',
        settings: { name: 'Finie', status: 'win', createdBy: 'bob' },
        players: [alice],
      }),
    ]

    app = await renderApp('/')

    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Tes parties en cours'))
    const text = app.wrapper.text()
    expect(text).toContain('Contre le bot · facile')
    expect(app.wrapper.find('a[href="/game/mine"]').text()).toBe('Reprendre')
    expect(text).not.toContain('Finie')
    expect(text).toContain("Aucune partie ouverte pour l'instant")
  })

  it('hides my games section when I have none', async () => {
    logInAs('alice', 'Alice')

    app = await renderApp('/')

    expect(app.wrapper.text()).not.toContain('Tes parties en cours')
    expect(app.wrapper.text()).toContain("Aucune partie ouverte pour l'instant")
  })

  it('credits the sources of the word proximity scores', async () => {
    logInAs('alice', 'Alice')

    app = await renderApp('/')

    const footer = app.wrapper.find('footer')
    expect(footer.text()).toContain('fastText')
    expect(footer.text()).toContain('Lexique 3.83')
    expect(footer.findAll('a').map((a) => a.attributes('href'))).toEqual([
      'https://fasttext.cc/docs/en/crawl-vectors.html',
      'http://www.lexique.org',
    ])
  })

  it('asks a new visitor for a pseudo before anything else', async () => {
    app = await renderApp('/')
    const { wrapper } = app
    await vi.waitFor(() => expect(fakeGameServer.connections).toHaveLength(1))
    const [{ userId }] = fakeGameServer.connections

    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.text()).toContain('Bienvenue !')
    expect(dialog.find('button[aria-label="Fermer"]').exists()).toBe(false)
    // The random id is never shown as a name
    expect(wrapper.text()).not.toContain(userId)

    await dialog.find('input').setValue('  Camille ')
    await dialog.find('form').trigger('submit')

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Tu joues en tant que Camille')
    expect(localStorage.getItem('userName')).toBe('Camille')
    await vi.waitFor(() => expect(fakeGameServer.receivedEvents('UPDATE_PLAYER')).toHaveLength(1))
    const [message] = fakeGameServer.receivedEvents('UPDATE_PLAYER')
    expect(JSON.parse(message.content!)).toEqual({ userName: 'Camille' })
  })

  it('lets a known player change their pseudo from the header', async () => {
    logInAs('alice', 'Alice')
    app = await renderApp('/')
    const { wrapper } = app

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Tu joues en tant que Alice')

    await wrapper.find('button[aria-label="Modifier mon pseudo"]').trigger('click')
    const dialog = wrapper.find('[role="dialog"]')
    expect(dialog.text()).toContain('Modifier mon pseudo')
    const input = dialog.find('input')
    expect((input.element as HTMLInputElement).value).toBe('Alice')
    await input.setValue('Alice B.')
    await dialog.find('form').trigger('submit')

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Tu joues en tant que Alice B.')
  })

  it('gives a new visitor an id and a secret token, and remembers them', async () => {
    app = await renderApp('/')

    const [connection] = fakeGameServer.connections
    expect(connection.userId).not.toBe('')
    expect(localStorage.getItem('userId')).toBe(connection.userId)
    expect(connection.token).toMatch(/^[0-9a-f]{32}$/)
    expect(localStorage.getItem('userToken')).toBe(connection.token)
  })

  it('tells the player while the connection is lost, until it is back', async () => {
    logInAs('alice', 'Alice')
    app = await renderApp('/')
    await vi.waitFor(() => expect(fakeGameServer.connections).toHaveLength(1))

    fakeGameServer.dropConnections()

    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Connexion perdue'))
    await vi.waitFor(() => expect(app.wrapper.text()).not.toContain('Connexion perdue'), {
      timeout: 3000,
    })
  })

  it('starts a game against the bot in one click, then opens it', async () => {
    logInAs('alice', 'Alice')
    app = await renderApp('/')
    const { wrapper } = app

    await wrapper.find('input[name="bot-level"][value="hard"]').setValue(true)
    await buttonNamed(wrapper, 'Lancer la partie →').trigger('click')

    await vi.waitFor(() => expect(fakeGameServer.receivedEvents('CREATE_GAME')).toHaveLength(1))
    const [message] = fakeGameServer.receivedEvents('CREATE_GAME')
    expect(JSON.parse(message.content!)).toEqual({
      type: 'solo',
      botLevel: 'hard',
      name: 'Partie de Alice',
      maxPlayers: 2,
      duration: 2 * 60_000,
    })

    fakeGameServer.send(
      'CREATE_GAME',
      buildGame({
        gameId: 'solo-1',
        settings: { type: 'solo', botLevel: 'hard', status: 'started', createdBy: 'alice' },
        players: [
          { userId: 'alice', userName: 'Alice' },
          { userId: 'bot', userName: 'Bot (difficile)', isBot: true },
        ],
      }),
    )
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/game/solo-1'))
  })

  it('creates a game for several players from the form, then opens it', async () => {
    logInAs('alice', 'Alice')
    app = await renderApp('/')
    const { wrapper } = app

    await buttonNamed(wrapper, 'Créer une partie').trigger('click')
    const form = wrapper.find('[role="dialog"] form')
    expect((form.find('input[type="text"]').element as HTMLInputElement).value).toBe(
      'Partie de Alice',
    )
    await form.find('input[name="max-players"][value="4"]').setValue(true)
    await form.find('input[name="duration"][value="5"]').setValue(true)
    await form.trigger('submit')

    await vi.waitFor(() => expect(fakeGameServer.receivedEvents('CREATE_GAME')).toHaveLength(1))
    const [message] = fakeGameServer.receivedEvents('CREATE_GAME')
    expect(JSON.parse(message.content!)).toEqual({
      type: 'basic',
      name: 'Partie de Alice',
      maxPlayers: 4,
      duration: 5 * 60_000,
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    fakeGameServer.send(
      'CREATE_GAME',
      buildGame({ gameId: 'g2', settings: { createdBy: 'alice' } }),
    )
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/game/g2'))
  })

  it('stays on the lobby when another player creates a game', async () => {
    logInAs('alice', 'Alice')
    app = await renderApp('/')

    fakeGameServer.send(
      'CREATE_GAME',
      buildGame({ gameId: 'g3', settings: { name: 'Chez Bob', createdBy: 'bob' } }),
    )

    await vi.waitFor(() => expect(app.wrapper.text()).toContain('Chez Bob'))
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('shows why the server refused a message, until dismissed', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    logInAs('alice', 'Alice')
    app = await renderApp('/')
    const { wrapper } = app

    fakeGameServer.send('ERROR', 'Le mode Solo est indisponible')

    await vi.waitFor(() =>
      expect(wrapper.find('[role="alert"]').text()).toContain('Le mode Solo est indisponible'),
    )
    await wrapper.find('[role="alert"] button').trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })
})
