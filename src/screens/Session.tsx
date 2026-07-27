import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db/db'
import { getMound, saveMound, setWordHint } from '../db/repo'
import type { Mound, Word } from '../db/schema'
import { useStore } from '../store/useStore'
import { Icon } from '../components/Icon'
import {
  initRound,
  submit,
  activeCard,
  type RoundState,
  type Direction,
} from '../domain/round'
import { markCleared, nextNode, findNode } from '../domain/tree'
import { advanceStep, nextDueAt, moundStatusAt } from '../domain/ebbinghaus'

function nodeLabel(id: string | null): string {
  if (!id) return 'Повторение'
  const depth = Number(id.split('-')[0].slice(1))
  const idx = Number(id.split('-')[1]) + 1
  const kind = depth === 0 ? 'Группа' : depth === 1 ? 'Блок' : depth === 2 ? 'Сопка' : 'Мега'
  return `${kind} ${idx}`
}

const DIR_LABEL: Record<Direction, string> = {
  'front-back': 'Слово → Перевод',
  'back-front': 'Перевод → Слово',
}

export function Session() {
  const { moundId } = useParams()
  const nav = useNavigate()
  const settings = useStore((s) => s.settings)

  const [mound, setMound] = useState<Mound | null>(null)
  const [words, setWords] = useState<Map<string, Word>>(new Map())
  const [unitId, setUnitId] = useState<string | null>(null)
  const [round, setRound] = useState<RoundState | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [editingHint, setEditingHint] = useState(false)
  const [hintDraft, setHintDraft] = useState('')
  const [tick, setTick] = useState(0)
  const shownAt = useRef(0)
  const frozen = useRef(0)
  const forgotR1 = useRef(0)
  const totalRef = useRef(0)

  // Загрузка сопки и определение рабочей единицы.
  useEffect(() => {
    if (!moundId) return
    void (async () => {
      const m = await getMound(moundId)
      if (!m) return
      const learning = m.status === 'building'
      const node = learning ? findNode(m.tree, m.cursorNodeId ?? '') : null
      const wordIds = learning ? (node?.wordIds ?? []) : m.tree.wordIds
      const rows = await db.words.bulkGet(wordIds)
      const map = new Map<string, Word>()
      rows.forEach((r) => r && map.set(r.id, r))
      setMound(m)
      setWords(map)
      setUnitId(learning ? (node?.id ?? null) : null)
      totalRef.current = wordIds.length
      forgotR1.current = 0
      const r = initRound(wordIds)
      setRound(r)
      shownAt.current = Date.now()
      setRevealed(false)
    })()
  }, [moundId])

  // Живой таймер до переворота.
  useEffect(() => {
    if (revealed || !round || round.finished) return
    const t = setInterval(() => setTick((v) => v + 1), 100)
    return () => clearInterval(t)
  }, [revealed, round])

  const card = round ? activeCard(round) : null
  const word = card ? words.get(card.wordId) : null

  const elapsedSec = useMemo(() => {
    void tick
    const ms = revealed ? frozen.current : Date.now() - shownAt.current
    return (ms / 1000).toFixed(1)
  }, [tick, revealed])

  if (!mound || !round) return <div className="screen" />

  function reveal() {
    if (revealed) return
    frozen.current = Date.now() - shownAt.current
    setRevealed(true)
  }

  async function saveHint() {
    if (!word) return
    const hint = hintDraft.trim()
    await setWordHint(word.id, hint)
    setWords((prev) => {
      const next = new Map(prev)
      next.set(word.id, { ...word, hint: hint || undefined })
      return next
    })
    setEditingHint(false)
  }

  function answer(recalled: boolean) {
    if (!round || !card) return
    // Если карточку не переворачивали — замеряем время до нажатия кнопки.
    const elapsedMs = revealed ? frozen.current : Date.now() - shownAt.current
    if (round.roundNumber === 1 && !recalled) forgotR1.current += 1
    const next = submit(round, { recalled, elapsedMs }, settings.speedLimitSec)
    if (next.finished) {
      void finish()
      return
    }
    setRound(next)
    shownAt.current = Date.now()
    setRevealed(false)
    setEditingHint(false)
  }

  async function finish() {
    if (mound!.status === 'building') {
      const newTree = markCleared(mound!.tree, unitId ?? '')
      const nextC = nextNode(newTree)
      await saveMound({ ...mound!, tree: newTree, cursorNodeId: nextC?.id ?? null })
      nav(`/tree/${moundId}`, { replace: true })
    } else {
      const now = Date.now()
      // Досрочный повтор (сопка ещё отдыхает) — тренировка без продвижения по сетке.
      // Шаг Эббингауза двигается только когда наступил срок повторения.
      if (moundStatusAt(mound!.nextDueAt, now) === 'resting') {
        nav('/', { replace: true })
        return
      }
      const forgotRatio = totalRef.current ? forgotR1.current / totalRef.current : 0
      const { step, done } = advanceStep(
        mound!.ebbinghausStep,
        forgotRatio,
        settings.ebbinghausSchedule.length,
      )
      if (done) {
        await db.transaction('rw', db.words, db.mounds, async () => {
          for (const id of mound!.tree.wordIds)
            await db.words.update(id, { status: 'known' })
          await db.mounds.put({
            ...mound!,
            status: 'done',
            ebbinghausStep: step,
            nextDueAt: null,
          })
        })
      } else {
        await saveMound({
          ...mound!,
          ebbinghausStep: step,
          nextDueAt: nextDueAt(step, settings.ebbinghausSchedule, Date.now()),
          status: 'resting',
        })
      }
      nav('/', { replace: true })
    }
  }

  const promptSide = card?.direction === 'front-back' ? word?.front : word?.back
  const answerSide = card?.direction === 'front-back' ? word?.back : word?.front
  const promptLabel = card?.direction === 'front-back' ? 'Слово' : 'Перевод'
  const answerLabel = card?.direction === 'front-back' ? 'Перевод' : 'Слово'
  const roundProgress =
    round.total === 0 ? 1 : round.cleanCount / round.total

  return (
    <div className="session">
      <div className="session-top">
        <button className="icon-btn" aria-label="Закрыть" onClick={() => nav(-1)}>
          <Icon name="x" size={22} />
        </button>
        <span className="session-unit">{nodeLabel(unitId)}</span>
        <span className={'session-timer' + (revealed ? '' : ' live')}>
          <Icon name="hourglass" size={14} /> {elapsedSec} с
        </span>
      </div>
      <div className="session-progress">
        <div style={{ width: `${roundProgress * 100}%` }} />
      </div>

      <div className="session-body">
        <div className="dir-pill">{card && DIR_LABEL[card.direction]}</div>

        <div
          className="card flash-card"
          role="button"
          tabIndex={0}
          onClick={reveal}
          onKeyDown={(e) => e.key === 'Enter' && reveal()}
        >
          <div className="flash-label">{promptLabel}</div>
          <div className="flash-prompt">{promptSide}</div>
          {revealed && (
            <>
              <div className="flash-divider" />
              <div className="flash-label">{answerLabel}</div>
              <div className="flash-answer">{answerSide}</div>
              {editingHint ? (
                <div className="hint-editor" onClick={(e) => e.stopPropagation()}>
                  <input
                    className="field"
                    autoFocus
                    placeholder="Фонетическая ассоциация…"
                    value={hintDraft}
                    onChange={(e) => setHintDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveHint()}
                  />
                  <div className="row" style={{ gap: 8, marginTop: 8 }}>
                    <button className="btn btn-ghost hint-btn" onClick={() => setEditingHint(false)}>
                      Отмена
                    </button>
                    <button className="btn btn-primary hint-btn" onClick={saveHint}>
                      Сохранить
                    </button>
                  </div>
                </div>
              ) : word?.hint ? (
                <button
                  className="hint-chip"
                  onClick={(e) => {
                    e.stopPropagation()
                    setHintDraft(word.hint ?? '')
                    setEditingHint(true)
                  }}
                >
                  <Icon name="bulb" size={14} /> {word.hint}
                </button>
              ) : (
                <button
                  className="hint-add"
                  onClick={(e) => {
                    e.stopPropagation()
                    setHintDraft('')
                    setEditingHint(true)
                  }}
                >
                  <Icon name="bulb" size={13} /> + ассоциация
                </button>
              )}
            </>
          )}
        </div>

        <p className="flash-hint muted">
          {revealed
            ? `Отметьте честно — в максимум идёт ответ до ${settings.speedLimitSec} с`
            : `Уверены — жмите «Вспомнил». Нужна проверка — коснитесь карточки`}
        </p>
      </div>

      <div className="session-foot">
        <div className="spread" style={{ marginBottom: 8 }}>
          <span className="muted" style={{ fontSize: 13 }}>
            Максимальный потенциал
          </span>
          <span className="num" style={{ fontSize: 13 }}>
            {round.cleanCount}/{round.total} начисто
          </span>
        </div>
        <div className="dots" style={{ marginBottom: 16 }}>
          {Array.from({ length: round.total }).map((_, i) => (
            <span key={i} className={'dot' + (i < round.cleanCount ? ' dot-done' : '')} />
          ))}
        </div>
        <div className="row" style={{ gap: 12 }}>
          <button
            className="btn btn-ghost"
            style={{ flex: 1, color: 'var(--negative)' }}
            onClick={() => answer(false)}
          >
            <Icon name="x" size={18} /> Не вспомнил
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={() => answer(true)}
          >
            <Icon name="check" size={18} /> Вспомнил
          </button>
        </div>
      </div>
    </div>
  )
}
