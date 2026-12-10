import {
  removeGame,
  syncGame,
  type Game,
  type GameProperties,
  type PlayerSettings,
  type RequestMessage,
  type SocketPayload,
  type User,
} from '@word-guesser/shared'
import { defineStore } from 'pinia'
import { reactive } from 'vue'

type GamesState = {
  games: Game[]
  socket: WebSocket | null
  user: User
  // True from an unexpected disconnection until the connection is back
  connectionLost: boolean
  // The last message the server refused, shown until the player dismisses it
  serverError: string | null
  // The game this browser just created, once the server confirms it: the lobby opens it
  createdGameId: string | null
}

type ConnectionTarget = { userId: string; userName: string; token: string }

// Waits between reconnection attempts: doubles after each failure, up to the max
const RECONNECT_DELAY = { initial: 1000, max: 30_000 }

// In production the backend is served behind the same address as the page (see Caddyfile)
const webSocketBaseUrl = (): string => {
  if (import.meta.env.VITE_WEB_SOCKET_URL) return import.meta.env.VITE_WEB_SOCKET_URL
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}`
}

export const useGamesStore = defineStore('games', () => {
  const state: GamesState = reactive({
    games: [],
    socket: null as WebSocket | null,
    user: {
      userId: '',
      userName: '',
    },
    connectionLost: false,
    serverError: null,
    createdGameId: null,
  })

  // True from CREATE_GAME sent until the server answers it
  let isAwaitingCreatedGame = false

  let target: ConnectionTarget | null = null
  let reconnectDelay = RECONNECT_DELAY.initial
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined

  const handleServerMessage = (e: MessageEvent) => {
    const { event, payload }: SocketPayload = JSON.parse(e.data)
    switch (event) {
      case 'LIST_GAMES': {
        state.games = payload as Game[]
        break
      }
      case 'CREATE_GAME': {
        const game = payload as Game
        syncGame(game, state.games)
        // Every client hears of every new game: only take the one this browser asked for
        if (isAwaitingCreatedGame && game.settings.createdBy === state.user.userId) {
          isAwaitingCreatedGame = false
          state.createdGameId = game.gameId
        }
        break
      }
      case 'JOIN_GAME':
      case 'PLAY_ROUND':
      case 'CLOSE_CONNECTION':
      case 'QUIT_GAME':
      case 'UPDATE_PLAYER':
      case 'END_GAME': {
        const game = payload as Game
        if (game) {
          syncGame(game, state.games)
        }
        break
      }
      case 'DELETE_GAME': {
        const gameId = payload as string | false
        if (gameId) {
          removeGame(gameId, state.games)
        }
        break
      }
      case 'ERROR': {
        console.warn(`[WARN]: The server refused a message: ${payload}`)
        state.serverError = String(payload)
        isAwaitingCreatedGame = false
        break
      }
    }
  }

  // Opens the socket, and opens a new one each time it closes unexpectedly.
  // onFirstOpen is called once the connection is up.
  const openSocket = (onFirstOpen: () => void) => {
    if (!target) return
    const { userId, userName, token } = target
    const query = `userName=${encodeURIComponent(userName)}&token=${encodeURIComponent(token)}`
    const socket = new WebSocket(
      `${webSocketBaseUrl()}/connect/${encodeURIComponent(userId)}?${query}`,
    )
    state.socket = socket

    socket.onopen = () => {
      console.info(`[INFO]: Connected to socket with`, userId)
      state.connectionLost = false
      reconnectDelay = RECONNECT_DELAY.initial
      onFirstOpen()
    }

    // The server sends LIST_GAMES on every connection: a reconnection resyncs the games
    socket.onmessage = handleServerMessage

    socket.onclose = () => {
      // Ignore a socket that was replaced, or closed on purpose by disconnect()
      if (state.socket !== socket || !target) return
      console.info(`[INFO]: Connection lost, retrying in ${reconnectDelay} ms`)
      state.connectionLost = true
      reconnectTimer = setTimeout(() => openSocket(onFirstOpen), reconnectDelay)
      reconnectDelay = Math.min(reconnectDelay * 2, RECONNECT_DELAY.max)
    }

    // A failed connection also fires close, which schedules the next attempt
    socket.onerror = (error) => {
      console.error(`[ERROR]: WebSocket error for ${userId}`, error)
    }
  }

  // Resolves once connected. Never rejects: while the server is unreachable,
  // it keeps retrying (see RECONNECT_DELAY).
  const connect = (userId: string, userName: string, token: string): Promise<void> => {
    if (state.socket && state.socket.readyState === WebSocket.OPEN) return Promise.resolve()
    target = { userId, userName, token }
    return new Promise((resolve) => openSocket(resolve))
  }

  const setUserId = (id: string) => {
    state.user.userId = id
    localStorage.setItem('userId', id)
  }

  const setUserName = (name: string) => {
    state.user.userName = name
    localStorage.setItem('userName', name)
    // Reconnections then announce the new name
    if (target) target.userName = name
  }

  const setUserToken = (token: string) => {
    localStorage.setItem('userToken', token)
  }

  const message = (message: Omit<RequestMessage, 'date'>) => {
    const { event, content, gameId } = message

    if (state.socket && state.socket.readyState === WebSocket.OPEN) {
      state.socket.send(JSON.stringify({ content, date: Date.now(), event, gameId }))
    } else {
      console.error(
        `[ERROR]: WebSocket is not open for game ${state.user.userId}. Cannot send message.`,
      )
    }
  }

  const createGame = (gameProperties: GameProperties) => {
    isAwaitingCreatedGame = true
    message({ event: 'CREATE_GAME', content: JSON.stringify(gameProperties) })
  }

  const joinGame = (gameId: string) => {
    message({ gameId, event: 'JOIN_GAME' })
  }

  const deleteGame = (gameId: string) => {
    message({ gameId, event: 'DELETE_GAME' })
  }

  const quitGame = (gameId: string) => {
    message({ gameId, event: 'QUIT_GAME' })
  }

  const playRound = (gameId: string, content: string) => {
    message({ gameId, event: 'PLAY_ROUND', content })
  }

  const updatePlayerSettings = (settings: PlayerSettings) => {
    message({ event: 'UPDATE_PLAYER', content: JSON.stringify(settings) })
  }

  const disconnect = () => {
    target = null
    clearTimeout(reconnectTimer)
    state.connectionLost = false
    if (state.socket) {
      state.socket.close()
    }
  }

  return {
    connect,
    message,
    disconnect,
    state,
    createGame,
    joinGame,
    quitGame,
    deleteGame,
    playRound,
    updatePlayerSettings,
    setUserId,
    setUserName,
    setUserToken,
  }
})
