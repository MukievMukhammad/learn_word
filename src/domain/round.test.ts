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

describe('раунд-робин максимального потенциала', () => {
  it('полный чистый круг завершает раунд', () => {
    const s = runAll(initRound(['a', 'b', 'c']), () => fast)
    expect(s.finished).toBe(true)
    expect(s.streak).toBe(3)
    expect(progress(s)).toBe(1)
  })

  it('чистая карточка уходит в конец стопки', () => {
    let s = initRound(['a', 'b', 'c'])
    s = submit(s, fast, 5) // a чисто, но серия 1/3 — раунд не закончен
    expect(s.finished).toBe(false)
    expect(s.queue.map((c) => c.wordId)).toEqual(['b', 'c', 'a'])
  })

  it('нечистая карточка вставляется в середину стопки', () => {
    let s = initRound(['a', 'b', 'c', 'd', 'e'])
    s = submit(s, forgot, 5) // a → в середину остатка [b,c,d,e]
    expect(s.queue.map((c) => c.wordId)).toEqual(['b', 'c', 'a', 'd', 'e'])
    expect(s.streak).toBe(0)
  })

  it('нечистый ответ сбрасывает серию', () => {
    let s = initRound(['a', 'b', 'c'])
    s = submit(s, fast, 5) // серия 1
    s = submit(s, fast, 5) // серия 2
    s = submit(s, slow, 5) // сброс
    expect(s.streak).toBe(0)
    expect(s.finished).toBe(false)
  })

  it('после сброса нужен полный чистый круг заново', () => {
    let s = initRound(['a', 'b'])
    s = submit(s, fast, 5) // a чисто (1/2)
    s = submit(s, forgot, 5) // b забыл → серия 0
    s = submit(s, fast, 5) // чисто (1/2)
    expect(s.finished).toBe(false)
    s = submit(s, fast, 5) // чисто (2/2) → раунд завершён
    expect(s.finished).toBe(true)
  })

  it('направление переворачивается при каждом возврате в стопку', () => {
    let s = initRound(['a', 'b']) // a: front-back
    s = submit(s, fast, 5) // a чисто → в конец с back-front
    expect(s.queue.find((c) => c.wordId === 'a')?.direction).toBe('back-front')
    s = submit(s, forgot, 5) // b (back-front) забыл → вернулась с front-back
    expect(s.queue.find((c) => c.wordId === 'b')?.direction).toBe('front-back')
  })

  it('firstMisses считает только «не вспомнил» при первом показе', () => {
    let s = initRound(['a', 'b'])
    s = submit(s, forgot, 5) // a: первый показ, забыл → 1
    expect(s.firstMisses).toBe(1)
    expect(activeCard(s)?.wordId).toBe('a') // вернулась в начало пустого остатка
    s = submit(s, forgot, 5) // a: повторный промах — счётчик не растёт
    expect(s.firstMisses).toBe(1)
    s = submit(s, fast, 5) // a чисто → в конец, активной стала b
    expect(activeCard(s)?.wordId).toBe('b')
    s = submit(s, slow, 5) // b: первый показ, вспомнил медленно → не считается
    expect(s.firstMisses).toBe(1)
  })

  it('одно слово: чистый ответ сразу завершает раунд', () => {
    let s = initRound(['a'])
    s = submit(s, fast, 5)
    expect(s.finished).toBe(true)
  })

  it('одно слово: нечистый ответ возвращает его же', () => {
    let s = initRound(['a'])
    s = submit(s, forgot, 5)
    expect(s.finished).toBe(false)
    expect(activeCard(s)?.wordId).toBe('a')
  })

  it('пустая единица сразу завершена', () => {
    expect(initRound([]).finished).toBe(true)
  })
})
