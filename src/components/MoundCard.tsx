import type { Mound } from '../db/schema'
import { Icon } from './Icon'
import { formatTimeUntil } from '../domain/ebbinghaus'
import { flatten } from '../domain/tree'

type Live = 'building' | 'resting' | 'due' | 'overdue'

interface Props {
  mound: Mound
  live: Live
  topicName: string
  scheduleLen: number
  now: number
  onOpen: () => void
}

const STATUS: Record<Live, { label: string; cls: string }> = {
  building: { label: 'Обучение', cls: 'pill-accent' },
  resting: { label: 'Отдыхает', cls: 'pill-muted' },
  due: { label: 'Готова', cls: 'pill-positive' },
  overdue: { label: 'Просрочена', cls: 'pill-warn' },
}

export function MoundCard({
  mound,
  live,
  topicName,
  scheduleLen,
  now,
  onOpen,
}: Props) {
  const words = mound.tree.wordIds.length
  const status = STATUS[live]

  // Точки прогресса
  const nodes = flatten(mound.tree).filter((n) => n.children.length === 0)
  const dots =
    live === 'building'
      ? { total: nodes.length, filled: nodes.filter((n) => n.cleared).length }
      : { total: scheduleLen, filled: Math.max(0, mound.ebbinghausStep + 1) }

  const meta =
    live === 'building'
      ? `${words} слов · обучение по дереву`
      : `${words} слов · шаг ${Math.max(1, mound.ebbinghausStep + 1)}/${scheduleLen}`

  const when =
    live === 'resting' && mound.nextDueAt
      ? formatTimeUntil(mound.nextDueAt, now)
      : null

  const cta =
    live === 'building'
      ? 'Продолжить'
      : live === 'resting'
        ? 'Ещё рано'
        : live === 'overdue'
          ? 'Повторить сейчас'
          : 'Повторить'

  // Отдыхающую (не созревшую) сопку нельзя повторять досрочно — иначе шаг Эббингауза
  // продвинулся бы без реального интервала.
  const startable = live !== 'resting'

  return (
    <div className="card mound-card">
      <div className="spread" style={{ marginBottom: 6 }}>
        <div style={{ fontWeight: 600, fontSize: 17 }}>{topicName}</div>
        <span className={`pill ${status.cls}`}>{status.label}</span>
      </div>
      <div className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
        {meta}
        {when ? ` · ${when}` : ''}
      </div>
      <div className="dots" style={{ marginBottom: 16 }}>
        {Array.from({ length: dots.total }).map((_, i) => (
          <span
            key={i}
            className={'dot' + (i < dots.filled ? ' dot-done' : '')}
          />
        ))}
      </div>
      <button
        className={'btn btn-block ' + (startable ? 'btn-primary' : 'btn-ghost')}
        disabled={!startable}
        onClick={onOpen}
      >
        {startable && <Icon name="play" size={18} />}
        {cta}
      </button>
    </div>
  )
}
