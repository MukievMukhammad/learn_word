import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getMound, saveMound } from '../db/repo'
import { uid } from '../db/db'
import type { Mound, MoundNode } from '../db/schema'
import { useStore } from '../store/useStore'
import { AppHeader } from '../components/AppHeader'
import { Icon } from '../components/Icon'
import {
  flatten,
  nextNode,
  buildTree,
  clearedLeafWords,
  unclearedLeafWords,
} from '../domain/tree'
import { nextDueAt } from '../domain/ebbinghaus'

function shortLabel(n: MoundNode): string {
  const idx = Number(n.id.split('-')[1]) + 1
  if (n.depth === 0) return `Гр. ${idx}`
  if (n.depth === 1) return `Блок ${idx}`
  if (n.depth === 2) return 'Сопка'
  return 'Мега'
}

export function Tree() {
  const { moundId } = useParams()
  const nav = useNavigate()
  const settings = useStore((s) => s.settings)
  const schedule = settings.ebbinghausSchedule
  const [mound, setMound] = useState<Mound | null>(null)

  useEffect(() => {
    if (moundId) getMound(moundId).then((m) => setMound(m ?? null))
  }, [moundId])

  if (!mound) return <div className="screen" />

  const cursor = nextNode(mound.tree)
  const isFork = !!cursor && cursor.children.length > 0
  const allDone = cursor === null

  // Уровни: от корня (сверху) к листьям (снизу).
  const all = flatten(mound.tree)
  const maxDepth = Math.max(...all.map((n) => n.depth))
  const levels: MoundNode[][] = []
  for (let d = maxDepth; d >= 0; d--) {
    levels.push(all.filter((n) => n.depth === d))
  }

  async function rest() {
    // В ротацию уходят только реально выученные (закрытые) слова.
    const rested = clearedLeafWords(mound!.tree)
    const leftover = unclearedLeafWords(mound!.tree)
    const restedWords = rested.length > 0 ? rested : mound!.tree.wordIds
    const now = Date.now()

    // Текущая сопка становится ротационной: её дерево — ровно выученный набор.
    await saveMound({
      ...mound!,
      tree: buildTree(restedWords, settings.groupSize, settings.mergeFactor),
      status: 'resting',
      cursorNodeId: null,
      ebbinghausStep: 0,
      nextDueAt: nextDueAt(0, schedule, now),
    })

    // Невыученный остаток продолжает обучение отдельной сопкой (не теряется).
    if (rested.length > 0 && leftover.length > 0) {
      const tree = buildTree(leftover, settings.groupSize, settings.mergeFactor)
      await saveMound({
        id: uid('m_'),
        topicId: mound!.topicId,
        tree,
        cursorNodeId: nextNode(tree)?.id ?? null,
        ebbinghausStep: -1,
        nextDueAt: null,
        status: 'building',
        createdAt: now + 1,
      })
    }
    nav('/', { replace: true })
  }

  const continueLabel = allDone
    ? null
    : isFork
      ? `Дальше — объединить · ${shortLabel(cursor!)}`
      : `Учить · ${shortLabel(cursor!)}`

  return (
    <>
      <AppHeader title="Карта сопки" />
      <div className="screen" style={{ paddingTop: 4 }}>
        <div className="muted" style={{ fontSize: 13, marginBottom: 20 }}>
          {mound.tree.wordIds.length} слов в работе · объединение ×
          {mound.tree.children.length || '—'}
        </div>

        <div className="tree-map">
          {levels.map((row, ri) => (
            <div key={ri} className="tree-row">
              {ri > 0 && <div className="tree-conn" />}
              <div className="tree-chips">
                {row.map((n) => {
                  const active = cursor?.id === n.id
                  const cls = n.cleared
                    ? 'tree-chip tree-chip-done'
                    : active
                      ? 'tree-chip tree-chip-active'
                      : 'tree-chip tree-chip-locked'
                  return (
                    <div key={n.id} className={cls}>
                      <span>{shortLabel(n)}</span>
                      <span className="tree-chip-tag">
                        {n.cleared ? (
                          <Icon name="check" size={12} />
                        ) : active ? (
                          'вы здесь'
                        ) : (
                          <Icon name="hourglass" size={11} />
                        )}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="section-label" style={{ marginTop: 28 }}>
          {allDone
            ? 'Вся сопка доведена до максимума'
            : isFork
              ? 'Уровень доведён до максимума — что дальше?'
              : 'Продолжайте обучение групп'}
        </div>

        {continueLabel && (
          <button
            className="card fork-card fork-primary"
            onClick={() => nav(`/session/${moundId}`)}
          >
            <Icon name="activity" size={22} color="var(--on-accent)" />
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontWeight: 600 }}>{continueLabel}</div>
              <div style={{ fontSize: 13, opacity: 0.85 }}>
                {isFork
                  ? 'Слить дочерние узлы и довести объединённый список'
                  : 'Довести группу до максимального потенциала'}
              </div>
            </div>
            <Icon name="chevron-right" size={20} color="var(--on-accent)" />
          </button>
        )}

        {(isFork || allDone) && (
          <button className="card fork-card fork-ghost" onClick={rest}>
            <Icon name="coffee" size={22} color="var(--text-secondary)" />
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontWeight: 600 }}>Отдых — закрыть сопку</div>
              <div className="muted" style={{ fontSize: 13 }}>
                Запустить таймер повторения по Эббингаузу
              </div>
            </div>
            <Icon name="chevron-right" size={20} color="var(--text-muted)" />
          </button>
        )}
      </div>
    </>
  )
}
