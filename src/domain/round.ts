// Движок круга и максимального потенциала (§5).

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
  current: Card[] // оставшиеся карточки текущего круга (индекс 0 — активная)
  bonus: Card[] // нечистые карточки, копятся для довесочного круга
  cleanCount: number // сколько слов доведено до максимума (для прогресса)
  total: number
  roundNumber: number
  finished: boolean
}

function flip(d: Direction): Direction {
  return d === 'front-back' ? 'back-front' : 'front-back'
}

/** Слово засчитано чисто = «вспомнил» И уложился в лимит скорости (§5). */
export function isClean(result: CardResult, speedLimitSec: number): boolean {
  return result.recalled && result.elapsedMs <= speedLimitSec * 1000
}

/** Начальная очередь: направление перевода чередуется по позиции. */
export function buildQueue(wordIds: string[]): Card[] {
  return wordIds.map((wordId, i) => ({
    wordId,
    direction: i % 2 === 0 ? 'front-back' : 'back-front',
  }))
}

export function initRound(wordIds: string[]): RoundState {
  const current = buildQueue(wordIds)
  return {
    current,
    bonus: [],
    cleanCount: 0,
    total: wordIds.length,
    roundNumber: 1,
    finished: current.length === 0,
  }
}

export function activeCard(state: RoundState): Card | null {
  return state.current[0] ?? null
}

/** Обрабатывает результат активной карточки и продвигает состояние.
 *  Нечистые уходят в довесочный круг (с перевёрнутым направлением),
 *  круг повторяется, пока не пройдёт полностью начисто. */
export function submit(
  state: RoundState,
  result: CardResult,
  speedLimitSec: number,
): RoundState {
  const [card, ...rest] = state.current
  if (!card) return state

  const clean = isClean(result, speedLimitSec)
  const cleanCount = clean ? state.cleanCount + 1 : state.cleanCount
  const bonus = clean
    ? state.bonus
    : [...state.bonus, { ...card, direction: flip(card.direction) }]

  if (rest.length > 0) {
    return { ...state, current: rest, bonus, cleanCount }
  }

  // Круг закончился.
  if (bonus.length === 0) {
    return { ...state, current: [], bonus: [], cleanCount, finished: true }
  }
  // Стартуем довесочный круг из нечистых.
  return {
    ...state,
    current: bonus,
    bonus: [],
    cleanCount,
    roundNumber: state.roundNumber + 1,
  }
}

export function progress(state: RoundState): number {
  return state.total === 0 ? 1 : state.cleanCount / state.total
}
