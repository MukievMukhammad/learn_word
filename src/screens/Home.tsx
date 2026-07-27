import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { db } from '../db/db'
import { useStore } from '../store/useStore'
import { Icon } from '../components/Icon'
import { MoundCard } from '../components/MoundCard'
import { StatCell } from '../components/StatCell'
import { moundStatusAt } from '../domain/ebbinghaus'

function today(): string {
  const s = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function Home() {
  const nav = useNavigate()
  const schedule = useStore((s) => s.settings.ebbinghausSchedule)

  const data = useLiveQuery(async () => {
    const [mounds, topics, learning, known] = await Promise.all([
      db.mounds.toArray(),
      db.topics.toArray(),
      db.words.where('status').equals('learning').count(),
      db.words.where('status').equals('known').count(),
    ])
    return { mounds, topics, learning, known }
  }, [])

  if (!data) return <div className="screen" />

  const { mounds, topics, learning, known } = data
  const now = Date.now()
  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? '—'

  const withStatus = mounds
    .filter((m) => m.status !== 'done')
    .map((m) => ({
      m,
      live:
        m.status === 'building'
          ? ('building' as const)
          : moundStatusAt(m.nextDueAt, now),
    }))

  const rank = (s: string) =>
    s === 'overdue' ? 0 : s === 'due' ? 1 : s === 'building' ? 2 : 3
  withStatus.sort((a, b) => rank(a.live) - rank(b.live))

  const dueCount = withStatus.filter(
    (x) => x.live === 'due' || x.live === 'overdue',
  ).length

  return (
    <div className="screen">
      <div className="spread" style={{ marginBottom: 20 }}>
        <div>
          <div className="screen-title">Сегодня</div>
          <div className="muted" style={{ fontSize: 14 }}>
            {today()}
          </div>
        </div>
        <button
          className="icon-btn"
          style={{ border: '1px solid var(--border-default)' }}
          aria-label="Прогресс"
          onClick={() => nav('/stats')}
        >
          <Icon name="activity" size={20} color="var(--accent)" />
        </button>
      </div>

      <div className="card stat-strip">
        <StatCell n={dueCount} label="к повтору" tone="accent" size={28} />
        <StatCell n={learning} label="учу сейчас" size={28} />
        <StatCell n={known} label="выучено" tone="positive" size={28} />
      </div>

      <div className="section-label" style={{ marginTop: 24 }}>
        К повторению
      </div>

      {withStatus.length === 0 ? (
        <div className="empty-state">
          <p>Пока нет сопок в работе.</p>
          <button className="btn btn-primary" onClick={() => nav('/topics')}>
            Перейти к темам
          </button>
        </div>
      ) : (
        withStatus.map(({ m, live }) => (
          <MoundCard
            key={m.id}
            mound={m}
            live={live}
            topicName={topicName(m.topicId)}
            scheduleLen={schedule.length}
            now={now}
            onOpen={() =>
              nav(m.status === 'building' ? `/tree/${m.id}` : `/session/${m.id}`)
            }
          />
        ))
      )}
    </div>
  )
}
