import { scoreLevel, type ScoreLevel } from '@word-guesser/shared'
import type { MessageScore } from '@/utils/helpers'

// Heat of a revealed round (see GLOSSARY.md):
// - a level and degrees for a scored pair of words;
// - 'unknown' when a word is not in the vector file;
// - 'none' when the server sent no score (semantics off).
export type HeatLevel = ScoreLevel | 'unknown' | 'none'
export type Heat = { level: HeatLevel; degrees: number | null }

export const HEAT_LABELS: Record<HeatLevel, string> = {
  low: 'Froid',
  medium: 'Tiède',
  high: 'Chaud',
  extreme: 'Brûlant',
  unknown: '?',
  none: '',
}

// CSS colour of a heat level (tokens in main.css)
export const heatColor = (level: HeatLevel): string =>
  level === 'unknown' || level === 'none' ? 'var(--color-ink)' : `var(--color-heat-${level})`

export const toDegrees = (score: number): number =>
  Math.min(100, Math.max(0, Math.round(score * 100)))

export function heatOf(score: MessageScore): Heat {
  if (score === undefined) return { level: 'none', degrees: null }
  if (score === null) return { level: 'unknown', degrees: null }
  return { level: scoreLevel(score), degrees: toDegrees(score) }
}

// From this score on, the cards are as close as they get (Brûlant starts at 0.58).
const FULL_CLOSENESS_SCORE = 0.7

// How close a score looks, from 0 (cold) to 1 (as hot as it gets): fills the gauge.
export const closeness = (score: number): number =>
  Math.min(1, Math.max(0, score / FULL_CLOSENESS_SCORE))

// Gap between the two cards of a row, in px: cold rows sit far apart, hot rows close in.
export const CARD_GAP = { max: 140, min: 56, neutral: 100 } as const

export function cardGap(score: MessageScore): number {
  if (score === undefined) return CARD_GAP.neutral
  if (score === null) return CARD_GAP.max
  return Math.round(CARD_GAP.max - closeness(score) * (CARD_GAP.max - CARD_GAP.min))
}
