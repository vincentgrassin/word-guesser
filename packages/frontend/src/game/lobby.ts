import { botLevelLabels, isPlayerInGame, type Game } from '@word-guesser/shared'

// What the lobby shows (see .scratch/lobby/spec.md):
// - mine: games still running that I play in or created. A basic game's creator
//   only takes a seat when opening the game;
// - open: games waiting for players that I could join.
// Finished games, and started games I am not in, are left out.
export function splitLobbyGames(games: Game[], userId: string): { mine: Game[]; open: Game[] } {
  const isRunning = (game: Game) => ['opened', 'started'].includes(game.settings.status)
  const isMine = (game: Game) => isPlayerInGame(userId, game) || game.settings.createdBy === userId
  return {
    mine: games.filter((game) => isRunning(game) && isMine(game)),
    open: games.filter((game) => game.settings.status === 'opened' && !isMine(game)),
  }
}

// The game timer only runs from the first complete round (startedAt, set by the server)
export function timeLeft(game: Game, now: number): number {
  const { startedAt, duration } = game.settings
  if (startedAt === undefined) return duration
  return Math.max(0, duration - (now - startedAt))
}

export function modeLabel(game: Game): string {
  const { type, botLevel, maxPlayers } = game.settings
  if (type === 'solo') return `Contre le bot · ${botLevelLabels[botLevel ?? 'normal']}`
  return `${maxPlayers} joueurs`
}

export const openGamesCountLabel = (count: number): string =>
  count === 1 ? '1 partie ouverte' : `${count} parties ouvertes`

export const creatorName = (game: Game): string | undefined =>
  game.players.find((player) => player.userId === game.settings.createdBy)?.userName

export const minutesLabel = (ms: number): string => `${Math.round(ms / 60_000)} min`
