import { describe, it, expect } from 'vitest'
import {
  buildTree,
  nextNode,
  markCleared,
  isComplete,
  findNode,
  countLeaves,
  clearedLeafWords,
  unclearedLeafWords,
} from './tree'

const ids = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`)

describe('buildTree', () => {
  it('одна группа при малом числе слов — корень является листом', () => {
    const t = buildTree(ids(5), 7, 3)
    expect(t.children).toHaveLength(0)
    expect(t.wordIds).toHaveLength(5)
  })

  it('нарезает на группы по groupSize', () => {
    const t = buildTree(ids(21), 7, 3) // 3 группы по 7 → 1 блок
    expect(t.depth).toBe(1)
    expect(t.children).toHaveLength(3)
    expect(t.children.every((c) => c.wordIds.length === 7)).toBe(true)
  })

  it('внутренний узел содержит объединение слов детей', () => {
    const t = buildTree(ids(21), 7, 3)
    expect(t.wordIds).toHaveLength(21)
    expect(new Set(t.wordIds).size).toBe(21)
  })

  it('укрупняет в несколько уровней по mergeFactor', () => {
    const t = buildTree(ids(63), 7, 3) // 9 групп → 3 блока → 1 сопка
    expect(t.depth).toBe(2)
    expect(t.children).toHaveLength(3)
    expect(countLeaves(t)).toBe(9)
  })

  it('пустой ввод — валидный пустой корень', () => {
    const t = buildTree([], 7, 3)
    expect(t.wordIds).toHaveLength(0)
    expect(t.children).toHaveLength(0)
  })
})

describe('nextNode (обход снизу-вверх)', () => {
  it('сначала выдаёт листья слева направо, затем родителя', () => {
    const t = buildTree(ids(21), 7, 3)
    const first = nextNode(t)
    expect(first?.id).toBe('L0-0')
  })

  it('после закрытия всех детей выдаёт родителя', () => {
    let t = buildTree(ids(21), 7, 3)
    t = markCleared(t, 'L0-0')
    t = markCleared(t, 'L0-1')
    t = markCleared(t, 'L0-2')
    expect(nextNode(t)?.id).toBe('L1-0') // корень
  })

  it('null когда всё дерево закрыто', () => {
    let t = buildTree(ids(7), 7, 3) // единственная группа-корень
    t = markCleared(t, t.id)
    expect(nextNode(t)).toBeNull()
    expect(isComplete(t)).toBe(true)
  })
})

describe('findNode', () => {
  it('находит узел по id', () => {
    const t = buildTree(ids(21), 7, 3)
    expect(findNode(t, 'L0-1')?.wordIds).toEqual(['w7', 'w8', 'w9', 'w10', 'w11', 'w12', 'w13'])
    expect(findNode(t, 'missing')).toBeNull()
  })
})

describe('разделение при «Отдыхе» (выученное / остаток)', () => {
  it('отдых на промежуточном узле: в ротацию только закрытые листья, остальное — остаток', () => {
    // 63 слова → 9 групп → 3 блока → корень. Закрываем группы блока 1.
    let t = buildTree(ids(63), 7, 3)
    t = markCleared(t, 'L0-0')
    t = markCleared(t, 'L0-1')
    t = markCleared(t, 'L0-2')
    const rested = clearedLeafWords(t)
    const leftover = unclearedLeafWords(t)
    expect(rested).toHaveLength(21) // блок 1
    expect(leftover).toHaveLength(42) // блоки 2 и 3
    // Ни одно слово не потеряно и нет пересечений.
    expect(new Set([...rested, ...leftover]).size).toBe(63)
  })

  it('всё дерево закрыто: остатка нет', () => {
    let t = buildTree(ids(14), 7, 3) // 2 группы → корень
    t = markCleared(t, 'L0-0')
    t = markCleared(t, 'L0-1')
    expect(clearedLeafWords(t)).toHaveLength(14)
    expect(unclearedLeafWords(t)).toHaveLength(0)
  })
})
