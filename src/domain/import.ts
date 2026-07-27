// Парсинг булк-импорта (§4.1): авто-разделитель, предпросмотр, отсев дублей.

export type Separator = 'tab' | 'semicolon' | 'comma' | 'dash' | 'space'

export const SEPARATOR_CHAR: Record<Separator, string> = {
  tab: '\t',
  semicolon: ';',
  comma: ',',
  dash: '-',
  space: ' ',
}

export const SEPARATOR_LABEL: Record<Separator, string> = {
  tab: 'Таб',
  semicolon: 'Точка с запятой',
  comma: 'Запятая',
  dash: 'Тире',
  space: 'Пробел',
}

export interface ParsedPair {
  front: string
  back: string
  hint?: string // фонетическая ассоциация (третья колонка)
}

export interface ImportPreview {
  separator: Separator
  pairs: ParsedPair[] // уникальные валидные пары
  brokenLines: string[] // строки, не разобранные в пару
  duplicatesWithinInput: number
}

// Приоритет при равенстве частоты: таб, ;, запятая, тире, пробел.
// Пробел — последний: явные разделители выигрывают при равном покрытии.
const DETECT_ORDER: Separator[] = ['tab', 'semicolon', 'comma', 'dash', 'space']

/** Определяет разделитель по числу непустых строк, где он встречается. */
export function detectSeparator(text: string): Separator {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  let best: Separator = 'tab'
  let bestCount = -1
  for (const sep of DETECT_ORDER) {
    const ch = SEPARATOR_CHAR[sep]
    // Для тире не считаем ведущий дефис в начале слова частью статистики —
    // достаточно, что символ присутствует не в позиции 0.
    const count = lines.filter((l) => l.indexOf(ch) > 0).length
    if (count > bestCount) {
      bestCount = count
      best = sep
    }
  }
  return best
}

/** Разбирает текст в пары по заданному разделителю. Первое вхождение отделяет слово,
 *  следующее (кроме пробела) — необязательную ассоциацию: «слово - перевод - ассоциация».
 *  Для пробела третья колонка не выделяется: перевод часто состоит из нескольких слов. */
export function parseImport(text: string, separator: Separator): ImportPreview {
  const ch = SEPARATOR_CHAR[separator]
  const pairs: ParsedPair[] = []
  const brokenLines: string[] = []
  const seen = new Set<string>()
  let duplicatesWithinInput = 0

  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const idx = line.indexOf(ch)
    if (idx <= 0) {
      brokenLines.push(raw)
      continue
    }
    const front = line.slice(0, idx).trim()
    const rest = line.slice(idx + ch.length).trim()
    if (!front || !rest) {
      brokenLines.push(raw)
      continue
    }
    let back = rest
    let hint: string | undefined
    if (separator !== 'space') {
      const idx2 = rest.indexOf(ch)
      if (idx2 > 0) {
        // rest тримнут и idx2 > 0 — часть до второго разделителя непуста.
        back = rest.slice(0, idx2).trim()
        const h = rest.slice(idx2 + ch.length).trim()
        if (h) hint = h
      }
    }
    const key = normalize(front)
    if (seen.has(key)) {
      duplicatesWithinInput++
      continue
    }
    seen.add(key)
    pairs.push(hint ? { front, back, hint } : { front, back })
  }

  return { separator, pairs, brokenLines, duplicatesWithinInput }
}

export interface DedupResult {
  toAdd: ParsedPair[]
  duplicatesAgainstTopic: number
}

/** Отсеивает пары, чьё слово уже есть в теме (§4.1 — дубли внутри темы пропускаются). */
export function filterAgainstExisting(
  pairs: ParsedPair[],
  existingFronts: string[],
): DedupResult {
  const existing = new Set(existingFronts.map(normalize))
  const toAdd: ParsedPair[] = []
  let duplicatesAgainstTopic = 0
  for (const p of pairs) {
    if (existing.has(normalize(p.front))) {
      duplicatesAgainstTopic++
      continue
    }
    toAdd.push(p)
  }
  return { toAdd, duplicatesAgainstTopic }
}

function normalize(s: string): string {
  return s.trim().toLowerCase()
}
