import websocketPlugin from '@fastify/websocket'
import {
  Game,
  Player,
  RequestMessage,
  SocketRequestParams,
  SocketRequestQuery,
  findGame,
  generateUID,
  hasPlayerLeftGame,
  removeGame,
  isPlayerInGame,
  isSingleWord,
} from '@word-guesser/shared'
import fastify from 'fastify'
import { createHash, timingSafeEqual } from 'node:crypto'
import {
  LIMITS,
  broadcast,
  broadcastGame,
  broadcastToOne,
  buildInitialGame,
  buildBot,
  canSeeGame,
  canDeleteGame,
  canPlayRound,
  clientAddress,
  findPlayer,
  findPlayerById,
  gameForPlayer,
  isGameExpired,
  isOutOfTime,
  parseMessage,
  readText,
  removePlayerFromGame,
  removePlayerFromPlayers,
  updateGameStartTime,
  updateGameStatus,
  updateGameStatusTo,
  addPlayerToGame,
  updateRounds,
  updatePlayer,
  cleanPlayer,
} from './helpers.js'
import { loadState, saveState } from './persistence.js'
import { createTokenBucket, RateLimit, TokenBucket } from './rateLimit.js'
import { chooseBotWord, isSemanticOn } from './semantic.js'

// Largest WebSocket message accepted, in bytes: game messages are a few hundred.
const MAX_MESSAGE_SIZE = 16 * 1024
const CLEANUP_INTERVAL = 60_000
// How often the server checks whether a game ran out of time
const CLOCK_INTERVAL = 1000
// A client whose messages keep being refused for going too fast is disconnected
const MAX_REFUSED_MESSAGES = 20
// WebSocket close code for "policy violation"
const POLICY_VIOLATION = 1008
// The browser generates 32 hex characters; anything much shorter is guessable
const TOKEN_LENGTH = { min: 16, max: 128 }

// Only a hash of each token is kept, so a leak of the server state reveals no token.
const hashToken = (token: string) => createHash('sha256').update(token).digest()

type LimitOptions = {
  maxGames?: number
  // Games still being played (opened or started) created from one IP address
  maxOpenGamesPerAddress?: number
  // WebSocket connections open at the same time from one IP address
  maxConnectionsPerAddress?: number
  // Messages one connection may send
  messageRate?: RateLimit
  // Connections one IP address may open
  connectionRate?: RateLimit
}

const DEFAULT_LIMITS: Required<LimitOptions> = {
  maxGames: LIMITS.maxGames,
  maxOpenGamesPerAddress: 3,
  maxConnectionsPerAddress: 10,
  messageRate: { perSecond: 10, burst: 20 },
  connectionRate: { perSecond: 20 / 60, burst: 20 },
}

type ServerOptions = LimitOptions & {
  // Where the state is saved, so games survive a restart. Nothing is saved without it.
  stateFile?: string
  // How long a bot waits before playing, in milliseconds, and where its choices
  // come from: tests make both fixed.
  botDelay?: () => number
  botRandom?: () => number
}

// A bot answers 1 to 3 s after a round starts, so it feels like a player.
const defaultBotDelay = () => 1000 + Math.random() * 2000

// Each call returns an independent server with its own in-memory state,
// so tests can start from a clean slate.
export function buildServer({
  stateFile,
  botDelay = defaultBotDelay,
  botRandom = Math.random,
  ...limits
}: ServerOptions = {}) {
  const options = { ...DEFAULT_LIMITS, ...limits }
  const server = fastify()
  const saved = stateFile ? loadState(stateFile) : undefined
  const games: Game[] = saved?.games ?? []
  const players: Player[] = []

  // Server-side only, never sent to clients (keyed by game id or IP address):
  const lastActivity = new Map<string, number>(saved?.lastActivity) // when each game last changed
  const creatorAddress = new Map<string, string>(saved?.creatorAddress) // which address created each game
  const connectionsPerAddress = new Map<string, number>()
  const connectionBuckets = new Map<string, TokenBucket>()
  const tokenHashes = new Map<string, Buffer>( // which token owns each user id
    saved?.tokenHashes.map(([userId, hash]) => [userId, Buffer.from(hash, 'hex')]),
  )
  // While the server stops, closing connections must not change the games being saved
  let isShuttingDown = false

  const save = () => {
    if (!stateFile) return
    try {
      saveState(stateFile, {
        games,
        lastActivity: [...lastActivity],
        creatorAddress: [...creatorAddress],
        tokenHashes: [...tokenHashes].map(([userId, hash]) => [userId, hash.toString('hex')]),
      })
    } catch (error) {
      console.error(`[ERROR]: Failed to save the state to ${stateFile}`, error)
    }
  }

  // Returns the reason to refuse this identity, if any. The first connection
  // of a user id reserves it for its token.
  const refuseIdentityReason = (userId: string, token: unknown): string | undefined => {
    if (
      typeof token !== 'string' ||
      token.length < TOKEN_LENGTH.min ||
      token.length > TOKEN_LENGTH.max
    ) {
      return 'Missing or invalid token'
    }
    const hash = hashToken(token)
    const owner = tokenHashes.get(userId)
    if (owner && !timingSafeEqual(owner, hash)) return 'This user id belongs to someone else'
    tokenHashes.set(userId, hash)
  }

  // An id with no open connection and no seat in a game can be taken again.
  const forgetUnusedIdentities = () => {
    tokenHashes.forEach((_, userId) => {
      const isConnected = players.some((p) => p.userId === userId)
      const hasSeat = games.some((game) => isPlayerInGame(userId, game))
      if (!isConnected && !hasSeat) tokenHashes.delete(userId)
    })
  }

  const touch = (game: Game) => lastActivity.set(game.gameId, Date.now())

  // The connected players a game is sent to: everyone, except for a Solo game.
  const audienceOf = (game: Game) => players.filter((player) => canSeeGame(player.userId, game))

  const deleteGame = (gameId: string) => {
    lastActivity.delete(gameId)
    creatorAddress.delete(gameId)
    return removeGame(gameId, games)
  }

  const openGamesCreatedFrom = (address: string) =>
    games.filter(
      (game) =>
        creatorAddress.get(game.gameId) === address &&
        (game.settings.status === 'opened' || game.settings.status === 'started'),
    ).length

  // The server alone decides when time is up: clients only display the timer.
  const endGamesOutOfTime = () => {
    const now = Date.now()
    games
      .filter((game) => isOutOfTime(game, now))
      .forEach((game) => {
        updateGameStatusTo(game, 'loss')
        touch(game)
        broadcastGame(audienceOf(game), 'END_GAME', game)
      })
  }

  const deleteExpiredGames = () => {
    const now = Date.now()
    const expired = games.filter((game) =>
      isGameExpired(game, lastActivity.get(game.gameId) ?? 0, now),
    )
    expired.forEach((game) => broadcast(audienceOf(game), 'DELETE_GAME', deleteGame(game.gameId)))
  }

  // A full bucket with no open connection carries no information: drop it.
  const forgetIdleAddresses = () => {
    connectionBuckets.forEach((bucket, address) => {
      if (bucket.isFull() && !connectionsPerAddress.has(address)) {
        connectionBuckets.delete(address)
      }
    })
  }

  // One move, from a connected player or a bot: same rules, same broadcast.
  const playWord = async (game: Game, userId: string, word: string, date: number) => {
    touch(game)
    await updateRounds(game, {
      event: 'PLAY_ROUND',
      gameId: game.gameId,
      content: word,
      date,
      userId,
      messageId: generateUID(),
    })
    updateGameStatus(game)
    updateGameStartTime(game)
    broadcastGame(audienceOf(game), 'PLAY_ROUND', game)
    // The round may be complete: the bots then start the next one
    scheduleBotMoves(game)
  }

  // Bot moves waiting for their delay, keyed by game id and bot id.
  const pendingBotMoves = new Map<string, ReturnType<typeof setTimeout>>()

  const hasPlayedCurrentRound = (game: Game, userId: string) => {
    const round = game.rounds[game.rounds.length - 1]
    return !!round && !round.isComplete && round.messages.some((m) => m.userId === userId)
  }

  // Each bot of the game that has not played the round yet plays after its delay.
  const scheduleBotMoves = (game: Game) => {
    if (!canPlayRound(game)) return
    game.players
      .filter((player) => player.isBot)
      .forEach((bot) => {
        const key = `${game.gameId}/${bot.userId}`
        if (pendingBotMoves.has(key) || hasPlayedCurrentRound(game, bot.userId)) return
        const timer = setTimeout(() => {
          pendingBotMoves.delete(key)
          playBotMove(game.gameId, bot.userId).catch((error) =>
            console.error(`[ERROR]: Bot ${bot.userId} failed to play`, error),
          )
        }, botDelay())
        pendingBotMoves.set(key, timer)
      })
  }

  // The game may have changed during the delay: check again before playing.
  const playBotMove = async (gameId: string, botId: string) => {
    const game = findGame(gameId, games)
    if (!game || !canPlayRound(game) || isOutOfTime(game, Date.now())) return
    if (!isPlayerInGame(botId, game) || hasPlayedCurrentRound(game, botId)) return

    // Completed rounds only: the bot never reads the words of the round being played.
    const completed = game.rounds.filter((round) => round.isComplete)
    const wordsWhere = (isWanted: (userId: string) => boolean) =>
      completed.flatMap((round) =>
        round.messages.filter((m) => isWanted(m.userId)).map((m) => m.content ?? ''),
      )
    const word = chooseBotWord({
      ownWords: wordsWhere((userId) => userId === botId),
      partnerWords: wordsWhere((userId) => userId !== botId),
      playedWords: wordsWhere(() => true),
      level: game.settings.botLevel ?? 'normal',
      random: botRandom,
    })
    if (word) await playWord(game, botId, word, Date.now())
  }

  // After a restart, the bots play the moves they had not played yet.
  games.forEach(scheduleBotMoves)

  const clockTimer = setInterval(endGamesOutOfTime, CLOCK_INTERVAL)
  const cleanupTimer = setInterval(() => {
    deleteExpiredGames()
    forgetIdleAddresses()
    forgetUnusedIdentities()
    save()
  }, CLEANUP_INTERVAL)

  // Added before the WebSocket plugin, so it runs before the plugin closes the connections
  server.addHook('preClose', async () => {
    isShuttingDown = true
  })
  server.addHook('onClose', async () => {
    clearInterval(clockTimer)
    clearInterval(cleanupTimer)
    pendingBotMoves.forEach((timer) => clearTimeout(timer))
    pendingBotMoves.clear()
    save()
  })

  // Returns the reason to refuse a new connection from this address, if any.
  const refuseConnectionReason = (address: string): string | undefined => {
    const bucket = connectionBuckets.get(address) ?? createTokenBucket(options.connectionRate)
    connectionBuckets.set(address, bucket)
    if (!bucket.take()) return 'Too many connections, try again later'
    if ((connectionsPerAddress.get(address) ?? 0) >= options.maxConnectionsPerAddress) {
      return 'Too many open connections'
    }
  }

  const releaseConnection = (address: string) => {
    const remaining = (connectionsPerAddress.get(address) ?? 1) - 1
    if (remaining > 0) connectionsPerAddress.set(address, remaining)
    else connectionsPerAddress.delete(address)
  }

  // Polled by Docker (docker-compose.prod.yml). Not reachable from outside:
  // Caddy only forwards /connect/* to the backend.
  // semantic: 'off' means the word vectors could not be loaded (see the startup logs)
  server.get('/health', async () => ({ status: 'ok', semantic: isSemanticOn() ? 'on' : 'off' }))

  server.register(websocketPlugin, { options: { maxPayload: MAX_MESSAGE_SIZE } })

  server.register(async function (fastify) {
    fastify.get(
      '/connect/:userId',
      { websocket: true },
      (socket /* WebSocket */, req /* FastifyRequest */) => {
        const address = clientAddress(req.headers['x-forwarded-for'], req.raw.socket?.remoteAddress)
        const connectionRefused = refuseConnectionReason(address)
        if (connectionRefused) {
          console.error(`[ERROR]: Connection from ${address} refused: ${connectionRefused}`)
          socket.close(POLICY_VIOLATION, connectionRefused)
          return
        }
        const userId = (req.params as SocketRequestParams).userId
        const query = req.query as SocketRequestQuery
        const identityRefused = refuseIdentityReason(userId, query.token)
        if (identityRefused) {
          console.error(`[ERROR]: Connection as ${userId} refused: ${identityRefused}`)
          socket.close(POLICY_VIOLATION, identityRefused)
          return
        }
        connectionsPerAddress.set(address, (connectionsPerAddress.get(address) ?? 0) + 1)

        const newPlayer: Player = {
          userId,
          socket,
          userName: readText(query.userName, LIMITS.userNameLength) || userId,
        }
        players.push(newPlayer)
        broadcastToOne(
          newPlayer,
          'LIST_GAMES',
          games
            .filter((game) => canSeeGame(userId, game))
            .map((game) => gameForPlayer(game, userId)),
        )

        const messageBucket = createTokenBucket(options.messageRate)
        let refusedForSpeed = 0

        // Tells the sender why its message was ignored; nobody else hears about it.
        const refuse = (reason: string) => {
          console.error(`[ERROR]: Message from ${userId} refused: ${reason}`)
          broadcastToOne(newPlayer, 'ERROR', reason)
        }

        const handleMessage = async (message: RequestMessage) => {
          const { event, gameId, content } = message
          const game = findGame(gameId, games)
          switch (event) {
            case 'CREATE_GAME': {
              if (games.length >= options.maxGames)
                return refuse('Trop de parties en cours, réessaie plus tard')
              if (openGamesCreatedFrom(address) >= options.maxOpenGamesPerAddress) {
                return refuse('Trop de parties ouvertes depuis ton adresse')
              }
              const newGame = buildInitialGame(generateUID(), userId, content)
              if (newGame.settings.type === 'solo') {
                // The bot needs the word vectors to think
                if (!isSemanticOn()) return refuse('Le mode Solo est indisponible')
                // Seated at once, the creator then the bot: the game starts
                addPlayerToGame(newGame, findPlayerById(userId, players))
                newGame.players.push(buildBot(newGame.settings.botLevel ?? 'normal'))
                updateGameStatus(newGame)
              }
              games.push(newGame)
              creatorAddress.set(newGame.gameId, address)
              touch(newGame)
              broadcastGame(audienceOf(newGame), event, newGame)
              // A Solo game starts at once: its bot plays the first round
              scheduleBotMoves(newGame)
              break
            }
            case 'JOIN_GAME': {
              if (!game) return refuse('Partie introuvable')
              if (!canSeeGame(userId, game)) return refuse('Cette partie est privée')
              touch(game)
              addPlayerToGame(game, findPlayerById(userId, players))
              updateGameStatus(game)
              broadcastGame(audienceOf(game), event, game)
              break
            }
            case 'PLAY_ROUND': {
              if (!game) return refuse('Partie introuvable')
              if (!canPlayRound(game)) return refuse("La partie n'est pas en cours")
              // The clock may not have ended the game yet: it only checks every second
              if (isOutOfTime(game, Date.now())) return refuse('Temps écoulé')
              const word = readText(content, LIMITS.wordLength)
              if (!word) return refuse('Mot vide')
              if (!isSingleWord(word))
                return refuse("Un seul mot : pas d'espace. Les tirets et apostrophes passent.")

              await playWord(game, userId, word, message.date)
              break
            }
            case 'QUIT_GAME': {
              if (!game) return refuse('Partie introuvable')
              // Without its player, a Solo game would only hold its bot
              if (game.settings.type === 'solo' && game.settings.createdBy === userId) {
                broadcast(audienceOf(game), 'DELETE_GAME', deleteGame(game.gameId))
                break
              }
              touch(game)
              removePlayerFromGame(userId, game)
              broadcastGame(audienceOf(game), event, game)
              break
            }
            case 'DELETE_GAME': {
              if (!game) return refuse('Partie introuvable')
              if (!canDeleteGame(userId, game))
                return refuse('Tu ne peux pas supprimer cette partie')
              broadcast(audienceOf(game), event, deleteGame(game.gameId))
              break
            }
            case 'UPDATE_PLAYER': {
              const player = findPlayerById(userId, players)
              if (!player || !updatePlayer(content, player))
                return refuse('Réglages du joueur invalides')
              games.forEach((game) => {
                const playerIndex = game.players.findIndex((p) => p.userId === player.userId)
                if (playerIndex !== -1) {
                  game.players[playerIndex] = cleanPlayer(player)
                  broadcastGame(audienceOf(game), event, game)
                }
              })
              break
            }
          }
        }

        socket.on('message', async (m: Buffer) => {
          if (!messageBucket.take()) {
            refusedForSpeed += 1
            if (refusedForSpeed >= MAX_REFUSED_MESSAGES) {
              socket.close(POLICY_VIOLATION, 'Too many messages')
              return
            }
            return refuse('Trop de messages, ralentis un peu')
          }

          const message = parseMessage(m)
          if (!message) return refuse('Message mal formé')
          // A failure while handling one message must never take the server down.
          try {
            await handleMessage(message)
          } catch (error) {
            console.error(`[ERROR]: Failed to handle ${message.event} from ${userId}`, error)
          }
        })

        // Clean up on disconnect
        socket.on('close', () => {
          releaseConnection(address)
          if (isShuttingDown) return
          const disconnectedPlayer = findPlayer(socket, players)

          if (!disconnectedPlayer) return
          const disconnectedUserId = disconnectedPlayer.userId
          removePlayerFromPlayers(disconnectedPlayer, players)
          const remainingConnections = findPlayerById(disconnectedUserId, players)
          if (!remainingConnections) {
            games.forEach((game) => {
              const isInGame = isPlayerInGame(disconnectedUserId, game)
              if (isInGame) {
                const hasLeftGame = hasPlayerLeftGame(disconnectedUserId, game)
                if (hasLeftGame) {
                  removePlayerFromGame(disconnectedUserId, game)
                }
                broadcastGame(audienceOf(game), 'CLOSE_CONNECTION', game)
              }
            })
          }
        })

        socket.on('error', (error: Error) => {
          console.error(`[ERROR]: WebSocket error for ${userId}`, error)
        })
      },
    )
  })

  return server
}
