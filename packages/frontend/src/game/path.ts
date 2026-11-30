import type { Game, Round, User } from '@word-guesser/shared'
import { sortRoundMessages, type MessageScore } from '@/utils/helpers'

// One player's card in a row of the path.
export type Seat = {
  user: User
  played: boolean
  // Known once the round is complete, or always for my own word
  word?: string
}

// One round of the path (see GLOSSARY.md): my card, the partner's card, and their heat.
export type PathRow = {
  index: number
  isComplete: boolean
  me: Seat
  partner?: Seat
  score: MessageScore
  isFusion: boolean
}

// The players of a team of 2 as seen by `userId`: me, and the first other player.
export function teamOf(game: Game, userId: string): { me?: User; partner?: User } {
  return {
    me: game.players.find((p) => p.userId === userId),
    partner: game.players.find((p) => p.userId !== userId),
  }
}

// Same rule as the server (areAllMessagesEquals): every word written identically.
const isFusionRound = (round: Round): boolean =>
  round.isComplete &&
  round.messages.length > 1 &&
  round.messages.every((m) => m.content === round.messages[0].content)

const seatOf = (user: User, round: Round | undefined): Seat => {
  const message = round?.messages.find((m) => m.userId === user.userId)
  return { user, played: !!message, word: message?.content }
}

const rowOf = (index: number, round: Round | undefined, me: User, partner?: User): PathRow => {
  const scores = round ? sortRoundMessages(me.userId, round) : undefined
  return {
    index,
    isComplete: !!round?.isComplete,
    me: seatOf(me, round),
    partner: partner && seatOf(partner, round),
    score: scores?.me?.score ?? scores?.others[0]?.score,
    isFusion: !!round && isFusionRound(round),
  }
}

// The rows of the path, oldest first. While the game is being played and the
// last round is complete (or there is none yet), a row waits for the next round.
export function pathRows(game: Game, userId: string): PathRow[] {
  const { me, partner } = teamOf(game, userId)
  if (!me) return []
  const rows = game.rounds.map((round, index) => rowOf(index, round, me, partner))
  const last = game.rounds[game.rounds.length - 1]
  if (game.settings.status === 'started' && (!last || last.isComplete)) {
    rows.push(rowOf(rows.length, undefined, me, partner))
  }
  return rows
}
