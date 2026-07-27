// Дерево сопки (§6): нарезка на группы и иерархическое укрупнение, обход снизу-вверх.

import type { MoundNode } from '../db/schema'

function chunk<T>(arr: T[], size: number): T[][] {
  if (size < 1) size = 1
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/** Строит дерево: листья-группы по groupSize, укрупнение по mergeFactor до единого корня.
 *  ID узлов детерминированы (L{depth}-{index}) — устойчивы к пересборке. */
export function buildTree(
  wordIds: string[],
  groupSize: number,
  mergeFactor: number,
): MoundNode {
  const factor = Math.max(2, mergeFactor)
  let level: MoundNode[] = chunk(wordIds, groupSize).map((ids, i) => ({
    id: `L0-${i}`,
    depth: 0,
    wordIds: ids,
    children: [],
    cleared: false,
  }))

  if (level.length === 0) {
    return { id: 'L0-0', depth: 0, wordIds: [], children: [], cleared: false }
  }

  let depth = 0
  while (level.length > 1) {
    depth++
    level = chunk(level, factor).map((kids, i) => ({
      id: `L${depth}-${i}`,
      depth,
      wordIds: kids.flatMap((k) => k.wordIds),
      children: kids,
      cleared: false,
    }))
  }
  return level[0]
}

/** Следующий незакрытый узел в пост-порядке (дети раньше родителя).
 *  Первый незакрытый в пост-порядке гарантированно имеет все дочерние закрытыми. */
export function nextNode(root: MoundNode): MoundNode | null {
  let found: MoundNode | null = null
  const visit = (n: MoundNode) => {
    if (found) return
    for (const c of n.children) {
      visit(c)
      if (found) return
    }
    if (!n.cleared) found = n
  }
  visit(root)
  return found
}

export function findNode(root: MoundNode, id: string): MoundNode | null {
  if (root.id === id) return root
  for (const c of root.children) {
    const hit = findNode(c, id)
    if (hit) return hit
  }
  return null
}

/** Возвращает новое дерево с узлом id, помеченным cleared (иммутабельно). */
export function markCleared(root: MoundNode, id: string): MoundNode {
  if (root.id === id) return { ...root, cleared: true }
  if (root.children.length === 0) return root
  return { ...root, children: root.children.map((c) => markCleared(c, id)) }
}

export function isComplete(root: MoundNode): boolean {
  return root.cleared
}

/** Плоский список всех узлов (пост-порядок) — для карты дерева и статистики. */
export function flatten(root: MoundNode): MoundNode[] {
  const out: MoundNode[] = []
  const visit = (n: MoundNode) => {
    n.children.forEach(visit)
    out.push(n)
  }
  visit(root)
  return out
}

export function countLeaves(root: MoundNode): number {
  if (root.children.length === 0) return 1
  return root.children.reduce((s, c) => s + countLeaves(c), 0)
}

/** Слова закрытых листовых групп — реально доведённые до максимума (уходят в ротацию). */
export function clearedLeafWords(root: MoundNode): string[] {
  return flatten(root)
    .filter((n) => n.children.length === 0 && n.cleared)
    .flatMap((n) => n.wordIds)
}

/** Слова незакрытых листовых групп — остаток, продолжающий обучение. */
export function unclearedLeafWords(root: MoundNode): string[] {
  return flatten(root)
    .filter((n) => n.children.length === 0 && !n.cleared)
    .flatMap((n) => n.wordIds)
}
