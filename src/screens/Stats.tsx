import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useStore } from '../store/useStore'
import { StatCell } from '../components/StatCell'

const AXIS = ['15м', '1ч', '2ч', '12ч', '1д', '3д', 'нед', 'мес']

/** Пилообразная кривая удержания — сигнатура. Иллюстрирует, как метод возвращает
 *  память к 100% и замедляет забывание с каждым повторением. */
function RetentionCurve() {
  const W = 320
  const H = 120
  const top = 12
  const bottom = 104
  const n = 8
  const step = W / n
  // Нижняя точка провала растёт с каждым повторением (память крепнет).
  const floor = (i: number) => 0.45 + i * 0.06
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const x0 = i * step
    pts.push([x0, top]) // возврат к 100%
    const depth = 1 - Math.min(0.92, floor(i))
    const yLow = top + depth * (bottom - top)
    // выборка спада внутри сегмента
    for (let s = 1; s <= 5; s++) {
      const t = s / 5
      const decay = 1 - Math.exp(-2.4 * t)
      pts.push([x0 + t * step, top + decay * (yLow - top)])
    }
  }
  const d = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ')
  const area = `${d} L${W} ${bottom} L0 ${bottom} Z`
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} width="100%" role="img" aria-label="Кривая удержания">
      <line x1="0" y1={bottom} x2={W} y2={bottom} stroke="var(--border-default)" />
      <path d={area} fill="var(--accent-soft)" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
      {AXIS.map((a, i) => (
        <text
          key={a}
          x={i * step + 2}
          y={H + 14}
          fontSize="9"
          fill="var(--text-muted)"
          fontFamily="var(--font-body)"
        >
          {a}
        </text>
      ))}
    </svg>
  )
}

export function Stats() {
  const scheduleLen = useStore((s) => s.settings.ebbinghausSchedule.length)

  const data = useLiveQuery(async () => {
    const [topics, words, mounds] = await Promise.all([
      db.topics.toArray(),
      db.words.toArray(),
      db.mounds.toArray(),
    ])
    return { topics, words, mounds }
  }, [])

  if (!data) return <div className="screen" />
  const { topics, words, mounds } = data

  const known = words.filter((w) => w.status === 'known' || w.status === 'archived').length
  const learning = words.filter((w) => w.status === 'learning').length
  const inRotation = mounds.filter((m) => m.status !== 'done' && m.status !== 'building').length

  const byTopic = topics
    .map((t) => {
      const tw = words.filter((w) => w.topicId === t.id)
      const done = tw.filter((w) => w.status === 'known' || w.status === 'archived').length
      const pct = tw.length ? Math.round((done / tw.length) * 100) : 0
      return { id: t.id, name: t.name, pct, total: tw.length }
    })
    .filter((t) => t.total > 0)

  return (
    <div className="screen">
      <div className="screen-title">Прогресс</div>
      <div className="muted" style={{ fontSize: 14, marginBottom: 20 }}>
        как слова держатся в памяти
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 20 }}>
        <div className="spread" style={{ marginBottom: 8 }}>
          <span className="section-label" style={{ margin: 0 }}>
            Кривая удержания
          </span>
          <span className="pill pill-accent">{scheduleLen} повторений</span>
        </div>
        <RetentionCurve />
        <p className="muted" style={{ fontSize: 13, marginTop: 8, marginBottom: 0 }}>
          Каждое повторение возвращает память к 100% и замедляет забывание.
        </p>
      </div>

      <div className="card stat-strip" style={{ marginBottom: 24 }}>
        <StatCell n={known} label="выучено" tone="positive" size={24} />
        <StatCell n={learning} label="в работе" tone="accent" size={24} />
        <StatCell n={inRotation} label="в ротации" size={24} />
      </div>

      <div className="section-label">Удержание по темам</div>
      {byTopic.length === 0 ? (
        <div className="empty-state">Пока нет данных — начните учить слова.</div>
      ) : (
        byTopic.map((t) => (
          <div key={t.id} style={{ marginBottom: 16 }}>
            <div className="spread" style={{ marginBottom: 6 }}>
              <span style={{ fontWeight: 500 }}>{t.name}</span>
              <span
                className="num"
                style={{
                  fontWeight: 600,
                  color: t.pct >= 75 ? 'var(--positive)' : 'var(--warn)',
                }}
              >
                {t.pct}%
              </span>
            </div>
            <div className="bar">
              <div
                className="bar-fill"
                style={{
                  width: `${t.pct}%`,
                  background: t.pct >= 75 ? 'var(--positive)' : 'var(--warn)',
                }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  )
}
