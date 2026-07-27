import { describe, it, expect } from 'vitest'
import {
  advanceStep,
  nextDueAt,
  moundStatusAt,
  formatTimeUntil,
} from './ebbinghaus'
import { DEFAULT_SCHEDULE_MIN } from '../db/schema'

const LEN = DEFAULT_SCHEDULE_MIN.length // 8

describe('advanceStep', () => {
  it('чистый проход → следующий шаг', () => {
    expect(advanceStep(0, 0, LEN)).toEqual({ step: 1, done: false })
  })
  it('немного забыл (>=25%) → откат на 1 шаг', () => {
    expect(advanceStep(3, 0.3, LEN)).toEqual({ step: 2, done: false })
  })
  it('много забыл (>=50%) → откат на 2 шага', () => {
    expect(advanceStep(3, 0.6, LEN)).toEqual({ step: 1, done: false })
  })
  it('откат не уходит ниже нуля', () => {
    expect(advanceStep(1, 0.9, LEN)).toEqual({ step: 0, done: false })
  })
  it('чистый проход последнего шага → done', () => {
    expect(advanceStep(LEN - 1, 0, LEN)).toEqual({ step: LEN - 1, done: true })
  })
})

describe('nextDueAt', () => {
  it('прибавляет интервал шага в мс', () => {
    const now = 1_000_000
    expect(nextDueAt(0, DEFAULT_SCHEDULE_MIN, now)).toBe(now + 15 * 60_000)
    expect(nextDueAt(1, DEFAULT_SCHEDULE_MIN, now)).toBe(now + 60 * 60_000)
  })
})

describe('moundStatusAt', () => {
  const due = 1_000_000
  it('до срока — resting', () => {
    expect(moundStatusAt(due, due - 1000)).toBe('resting')
  })
  it('после срока в пределах grace — due', () => {
    expect(moundStatusAt(due, due + 1000)).toBe('due')
  })
  it('сильно просрочено — overdue', () => {
    expect(moundStatusAt(due, due + 48 * 3600 * 1000)).toBe('overdue')
  })
  it('null — resting', () => {
    expect(moundStatusAt(null, 123)).toBe('resting')
  })
})

describe('formatTimeUntil', () => {
  it('минуты', () => {
    expect(formatTimeUntil(20 * 60_000, 0)).toBe('через 20 мин')
  })
  it('часы и минуты', () => {
    expect(formatTimeUntil(80 * 60_000, 0)).toBe('через 1 ч 20 мин')
  })
  it('дни со склонением', () => {
    expect(formatTimeUntil(3 * 24 * 3600 * 1000, 0)).toBe('через 3 дня')
    expect(formatTimeUntil(1 * 24 * 3600 * 1000, 0)).toBe('через 1 день')
  })
})
