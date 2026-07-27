import { describe, it, expect } from 'vitest'
import {
  isClean,
  buildQueue,
  initRound,
  submit,
  activeCard,
  progress,
  type RoundState,
} from './round'

const fast = { recalled: true, elapsedMs: 2000 }
const slow = { recalled: true, elapsedMs: 9000 }
const forgot = { recalled: false, elapsedMs: 1000 }

describe('isClean', () => {
  it('вспомнил и уложился в лимит → чисто', () => {
    expect(isClean(fast, 5)).toBe(true)
  })
  it('вспомнил, но медленно → не чисто', () => {
    expect(isClean(slow, 5)).toBe(false)
  })
  it('не вспомнил → не чисто', () => {
    expect(isClean(forgot, 5)).toBe(false)
  })
})

describe('buildQueue', () => {
  it('чередует направление перевода', () => {
    const q = buildQueue(['a', 'b', 'c'])
    expect(q.map((c) => c.direction)).toEqual([
      'front-back',
      'back-front',
      'front-back',
    ])
  })
})

function runAll(state: RoundState, result: () => typeof fast, limit = 5) {
  let s = state
  let guard = 0
  while (!s.finished && guard++ < 1000) {
    s = submit(s, result(), limit)
  }
  return s
}

describe('движок максимального потенциала', () => {
  it('чистый первый круг завершает единицу', () => {
    const s = runAll(initRound(['a', 'b', 'c']), () => fast)
    expect(s.finished).toBe(true)
    expect(s.cleanCount).toBe(3)
    expect(s.roundNumber).toBe(1)
    expect(progress(s)).toBe(1)
  })

  it('нечистые собираются в довесочный круг', () => {
    let s = initRound(['a', 'b'])
    s = submit(s, fast, 5) // a чисто
    s = submit(s, slow, 5) // b медленно → в довесок, круг перезапускается
    expect(s.finished).toBe(false)
    expect(s.roundNumber).toBe(2)
    expect(activeCard(s)?.wordId).toBe('b')
    expect(s.cleanCount).toBe(1)
  })

  it('довесочный круг повторяется до полного чистого прохода', () => {
    let s = initRound(['a', 'b'])
    s = submit(s, fast, 5) // a чисто
    s = submit(s, forgot, 5) // b забыл → круг 2 с [b]
    expect(s.roundNumber).toBe(2)
    s = submit(s, fast, 5) // b чисто → круг чистый → finished
    expect(s.finished).toBe(true)
    expect(s.cleanCount).toBe(2)
  })

  it('направление переворачивается при попадании в довесок', () => {
    let s = initRound(['a']) // старт front-back
    s = submit(s, forgot, 5)
    expect(activeCard(s)?.direction).toBe('back-front')
  })

  it('пустая единица сразу завершена', () => {
    expect(initRound([]).finished).toBe(true)
  })
})
