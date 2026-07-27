// Расписание Эббингауза (§7): продвижение по сетке, откат по результату, статусы очереди.

export interface StepOutcome {
  step: number
  done: boolean
}

/** Продвижение шага по итогам возврата.
 *  forgotRatio — доля «не вспомнил» в первом круге возврата.
 *  Чисто → следующий шаг; много забыл → откат на 1–2 шага (без штрафа, §7). */
export function advanceStep(
  currentStep: number,
  forgotRatio: number,
  scheduleLength: number,
): StepOutcome {
  if (forgotRatio >= 0.5) {
    return { step: Math.max(0, currentStep - 2), done: false }
  }
  if (forgotRatio >= 0.25) {
    return { step: Math.max(0, currentStep - 1), done: false }
  }
  const next = currentStep + 1
  if (next >= scheduleLength) {
    // Чистый проход последнего шага → сопка выучена.
    return { step: currentStep, done: true }
  }
  return { step: next, done: false }
}

/** Время следующего повторения = момент + интервал шага (в минутах). */
export function nextDueAt(
  step: number,
  scheduleMin: number[],
  fromMs: number,
): number {
  const interval = scheduleMin[Math.min(step, scheduleMin.length - 1)] ?? 0
  return fromMs + interval * 60_000
}

export type QueueStatus = 'resting' | 'due' | 'overdue'

/** Статус сопки в очереди повторений. overdueGraceMs — насколько можно просрочить
 *  прежде чем пометить «просрочена». */
export function moundStatusAt(
  nextDue: number | null,
  nowMs: number,
  overdueGraceMs = 24 * 60 * 60 * 1000,
): QueueStatus {
  if (nextDue == null) return 'resting'
  if (nowMs < nextDue) return 'resting'
  if (nowMs - nextDue > overdueGraceMs) return 'overdue'
  return 'due'
}

/** Человекочитаемый остаток времени: «через 1 ч 20 мин», «через 3 дня». */
export function formatTimeUntil(nextDue: number, nowMs: number): string {
  let ms = nextDue - nowMs
  if (ms <= 0) return 'сейчас'
  const min = Math.round(ms / 60_000)
  if (min < 60) return `через ${min} мин`
  const hours = Math.floor(min / 60)
  if (hours < 24) {
    const rem = min % 60
    return rem ? `через ${hours} ч ${rem} мин` : `через ${hours} ч`
  }
  const days = Math.floor(hours / 24)
  return `через ${days} ${plural(days, 'день', 'дня', 'дней')}`
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}
