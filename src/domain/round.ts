// Движок круга и максимального потенциала (§5).
// Раунд-робин: чистая карточка уходит в конец стопки, нечистая — в середину.
// Раунд завершён, когда вся стопка пройдена начисто подряд (серия = размеру стопки).

export type Direction = 'front-back' | 'back-front'

export interface Card {
  wordId: string
  direction: Direction
}

export interface CardResult {
  recalled: boolean
  elapsedMs: number
}

export interface RoundState {
  queue: Card[] // стопка раунд-робина (индекс 0 — активная)
  streak: number // подряд идущих чистых ответов
  total: number
  answered: string[] // wordId, уже показанные хотя бы раз
  firstMisses: number // слов «не вспомнил» при первом показе (для отката Эббингауза)
  finished: boolean
}

function flip(d: Direction): Direction {
  return d === 'front-back' ? 'back-front' : 'front-back'
}

/** Слово засчитано чисто = «вспомнил» И уложился в лимит скорости (§5). */
export function isClean(result: CardResult, speedLimitSec: number): boolean {
  return result.recalled && result.elapsedMs <= speedLimitSec * 1000
}

/** Начальная стопка: направление перевода чередуется по позиции. */
export function buildQueue(wordIds: string[]): Card[] {
  return wordIds.map((wordId, i) => ({
    wordId,
    direction: i % 2 === 0 ? 'front-back' : 'back-front',
  }))
}

export function initRound(wordIds: string[]): RoundState {
  const queue = buildQueue(wordIds)
  return {
    queue,
    streak: 0,
    total: wordIds.length,
    answered: [],
    firstMisses: 0,
    finished: queue.length === 0,
  }
}

export function activeCard(state: RoundState): Card | null {
  return state.queue[0] ?? null
}

/** Обрабатывает результат активной карточки.
 *  Чисто → карточка в конец стопки, серия растёт; серия длиной в стопку завершает раунд.
 *  Нечисто → карточка в середину стопки (повторится скоро), серия сбрасывается.
 *  При каждом возврате направление перевода переворачивается. */
export function submit(
  state: RoundState,
  result: CardResult,
  speedLimitSec: number,
): RoundState {
  const [card, ...rest] = state.queue
  if (!card || state.finished) return state

  const clean = isClean(result, speedLimitSec)
  const first = !state.answered.includes(card.wordId)
  const answered = first ? [...state.answered, card.wordId] : state.answered
  const firstMisses =
    first && !result.recalled ? state.firstMisses + 1 : state.firstMisses
  const streak = clean ? state.streak + 1 : 0

  if (clean && streak >= state.total) {
    return { ...state, queue: [], answered, firstMisses, streak, finished: true }
  }

  const returned = { ...card, direction: flip(card.direction) }
  const mid = Math.floor(rest.length / 2)
  const queue = clean
    ? [...rest, returned]
    : [...rest.slice(0, mid), returned, ...rest.slice(mid)]
  return { ...state, queue, answered, firstMisses, streak }
}

export function progress(state: RoundState): number {
  return state.total === 0 ? 1 : state.streak / state.total
}
