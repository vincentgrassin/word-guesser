import { describe, expect, it } from 'vitest'
import { CARD_GAP, cardGap, heatOf } from '../heat'

describe('heatOf', () => {
  it('gives the level and the degrees of a score', () => {
    expect(heatOf(0.22)).toEqual({ level: 'low', degrees: 22 })
    expect(heatOf(0.36)).toEqual({ level: 'medium', degrees: 36 })
    expect(heatOf(0.487)).toEqual({ level: 'high', degrees: 49 })
    expect(heatOf(0.61)).toEqual({ level: 'extreme', degrees: 61 })
  })

  it('keeps the degrees between 0 and 100', () => {
    expect(heatOf(-0.12).degrees).toBe(0)
    expect(heatOf(1).degrees).toBe(100)
  })

  it('has no degrees for an unknown word, nor without semantics', () => {
    expect(heatOf(null)).toEqual({ level: 'unknown', degrees: null })
    expect(heatOf(undefined)).toEqual({ level: 'none', degrees: null })
  })
})

describe('cardGap', () => {
  it('brings the cards closer as the score rises', () => {
    const gaps = [0.1, 0.36, 0.49, 0.62].map(cardGap)
    expect(gaps).toEqual([...gaps].sort((a, b) => b - a))
    expect(new Set(gaps).size).toBe(gaps.length)
  })

  it('stays between the widest and the closest gap', () => {
    expect(cardGap(-0.2)).toBe(CARD_GAP.max)
    expect(cardGap(0.95)).toBe(CARD_GAP.min)
  })

  it('keeps an unknown word far, and a game without semantics neutral', () => {
    expect(cardGap(null)).toBe(CARD_GAP.max)
    expect(cardGap(undefined)).toBe(CARD_GAP.neutral)
  })
})
