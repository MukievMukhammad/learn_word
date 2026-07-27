// Модель данных — все сущности сериализуемы (§3 спека). Время храним как epoch ms.

export type WordStatus = 'new' | 'learning' | 'known' | 'archived'

export interface Word {
  id: string
  topicId: string
  front: string // иностранное слово
  back: string // перевод (родной)
  hint?: string // фонетическая ассоциация-подсказка (мнемоника)
  status: WordStatus
  createdAt: number
}

export interface Topic {
  id: string
  name: string
  createdAt: number
}

export type MoundStatus =
  | 'building' // идёт первичное обучение по дереву
  | 'resting' // закрыта, ждёт следующего окна повторения
  | 'due' // пора повторить
  | 'overdue' // просрочена
  | 'done' // прошла всю сетку Эббингауза

// Узел дерева сопки (§6). Лист-группа: children пуст, wordIds — её слова.
// Внутренний узел: wordIds — объединение слов детей.
export interface MoundNode {
  id: string
  depth: number
  wordIds: string[]
  children: MoundNode[]
  cleared: boolean // доведён до максимального потенциала
}

export interface Mound {
  id: string
  topicId: string
  tree: MoundNode
  cursorNodeId: string | null // «вы здесь»
  ebbinghausStep: number // индекс в сетке; -1 пока идёт первичное обучение
  nextDueAt: number | null
  status: MoundStatus
  createdAt: number
}

export interface Settings {
  id: 'singleton'
  groupSize: number
  mergeFactor: number
  speedLimitSec: number
  ebbinghausSchedule: number[] // интервалы в минутах
}

// 15 мин → 1 ч → 2 ч → 12 ч → 1 день → 3 дня → неделя → месяц
export const DEFAULT_SCHEDULE_MIN = [15, 60, 120, 720, 1440, 4320, 10080, 43200]

export const DEFAULT_SETTINGS: Settings = {
  id: 'singleton',
  groupSize: 7,
  mergeFactor: 3,
  speedLimitSec: 5,
  ebbinghausSchedule: DEFAULT_SCHEDULE_MIN,
}
