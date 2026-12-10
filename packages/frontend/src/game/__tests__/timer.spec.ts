import { describe, expect, it } from 'vitest'
import { timerStage } from '../timer'

describe('timerStage', () => {
  it('stays calm above 30 seconds', () => {
    expect(timerStage(120_000)).toBe('calm')
    expect(timerStage(30_001)).toBe('calm')
  })

  it('warns from 30 seconds, then gets dangerous from 10 and hurries from 5', () => {
    expect(timerStage(30_000)).toBe('warn')
    expect(timerStage(10_001)).toBe('warn')
    expect(timerStage(10_000)).toBe('danger')
    expect(timerStage(5_001)).toBe('danger')
    expect(timerStage(5_000)).toBe('hurry')
    expect(timerStage(0)).toBe('hurry')
  })
})
