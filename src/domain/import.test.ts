import { describe, it, expect } from 'vitest'
import {
  detectSeparator,
  parseImport,
  filterAgainstExisting,
} from './import'

describe('detectSeparator', () => {
  it('определяет табуляцию', () => {
    expect(detectSeparator('hola\tпривет\ncasa\tдом')).toBe('tab')
  })
  it('определяет запятую', () => {
    expect(detectSeparator('hola,привет\ncasa,дом')).toBe('comma')
  })
  it('определяет тире', () => {
    expect(detectSeparator('hola - привет\ncasa - дом')).toBe('dash')
  })
  it('точка с запятой имеет приоритет над запятой при большем покрытии', () => {
    expect(detectSeparator('a;b\nc;d\ne;f')).toBe('semicolon')
  })
  it('определяет пробел, когда явных разделителей нет', () => {
    expect(detectSeparator('hola привет\ncasa дом')).toBe('space')
  })
  it('явный разделитель выигрывает у пробела при равном покрытии', () => {
    expect(detectSeparator('hola, привет\ncasa, дом')).toBe('comma')
  })
})

describe('parseImport', () => {
  it('разбирает валидные пары', () => {
    const r = parseImport('hola\tпривет\ncasa\tдом', 'tab')
    expect(r.pairs).toEqual([
      { front: 'hola', back: 'привет' },
      { front: 'casa', back: 'дом' },
    ])
    expect(r.brokenLines).toHaveLength(0)
  })

  it('битые строки без разделителя попадают в brokenLines', () => {
    const r = parseImport('hola\tпривет\nмусор без разделителя\ncasa\tдом', 'tab')
    expect(r.pairs).toHaveLength(2)
    expect(r.brokenLines).toEqual(['мусор без разделителя'])
  })

  it('считает дубли внутри ввода по слову без регистра', () => {
    const r = parseImport('hola\tпривет\nHOLA\tздравствуй\ncasa\tдом', 'tab')
    expect(r.pairs).toHaveLength(2)
    expect(r.duplicatesWithinInput).toBe(1)
  })

  it('третья колонка после разделителя становится ассоциацией (dash)', () => {
    const r = parseImport('get up - вставать - представь как встаёшь', 'dash')
    expect(r.pairs).toEqual([
      { front: 'get up', back: 'вставать', hint: 'представь как встаёшь' },
    ])
  })

  it('третья колонка работает с табуляцией', () => {
    const r = parseImport('hola\tпривет\tхола-хула\ncasa\tдом', 'tab')
    expect(r.pairs).toEqual([
      { front: 'hola', back: 'привет', hint: 'хола-хула' },
      { front: 'casa', back: 'дом' },
    ])
  })

  it('две колонки — hint отсутствует (нет ключа в объекте)', () => {
    const r = parseImport('hola - привет', 'dash')
    expect(r.pairs).toEqual([{ front: 'hola', back: 'привет' }])
    expect('hint' in r.pairs[0]).toBe(false)
  })

  it('пустая третья часть — hint отсутствует, перевод сохраняется', () => {
    const r = parseImport('hola - привет - ', 'dash')
    expect(r.pairs).toEqual([{ front: 'hola', back: 'привет' }])
  })

  it('пробел: делит по первому пробелу, перевод может быть из нескольких слов (третья колонка НЕ выделяется)', () => {
    const r = parseImport('casa дом жилище', 'space')
    expect(r.pairs).toEqual([{ front: 'casa', back: 'дом жилище' }])
  })

  it('пустой перевод — битая строка', () => {
    const r = parseImport('hola\t\ncasa\tдом', 'tab')
    expect(r.pairs).toHaveLength(1)
    expect(r.brokenLines).toHaveLength(1)
  })
})

describe('filterAgainstExisting', () => {
  it('отсеивает уже существующие слова темы', () => {
    const pairs = [
      { front: 'hola', back: 'привет' },
      { front: 'casa', back: 'дом' },
    ]
    const r = filterAgainstExisting(pairs, ['Hola'])
    expect(r.toAdd).toEqual([{ front: 'casa', back: 'дом' }])
    expect(r.duplicatesAgainstTopic).toBe(1)
  })
})
