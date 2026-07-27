import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db/db'
import { createMound, deleteTopic } from '../db/repo'
import { useStore } from '../store/useStore'
import { AppHeader } from '../components/AppHeader'
import { Icon } from '../components/Icon'
import { StatCell } from '../components/StatCell'

export function TopicDetail() {
  const { topicId } = useParams()
  const nav = useNavigate()
  const settings = useStore((s) => s.settings)

  const data = useLiveQuery(async () => {
    if (!topicId) return null
    const topic = await db.topics.get(topicId)
    if (!topic) return null
    const words = await db.words.where('topicId').equals(topicId).toArray()
    const mounds = await db.mounds.where('topicId').equals(topicId).toArray()
    return { topic, words, mounds }
  }, [topicId])

  if (!data) return <div className="screen" />
  const { topic, words, mounds } = data

  const count = (s: string) => words.filter((w) => w.status === s).length
  const newCount = count('new')

  async function startLearning() {
    if (!topicId) return
    const m = await createMound(topicId, settings)
    if (m) nav(`/tree/${m.id}`)
  }

  async function removeTopic() {
    if (!topicId) return
    if (!confirm(`Удалить тему «${topic.name}» со всеми словами?`)) return
    await deleteTopic(topicId)
    nav('/topics')
  }

  return (
    <>
      <AppHeader
        title={topic.name}
        right={
          <button className="icon-btn" aria-label="Удалить тему" onClick={removeTopic}>
            <Icon name="trash" size={20} color="var(--negative)" />
          </button>
        }
      />
      <div className="screen" style={{ paddingTop: 4 }}>
        <div className="card stat-strip" style={{ marginBottom: 20 }}>
          <StatCell n={newCount} label="учить" tone="accent" />
          <StatCell n={count('learning')} label="в работе" />
          <StatCell n={count('known') + count('archived')} label="знаю" tone="positive" />
        </div>

        <div className="row" style={{ gap: 10, marginBottom: 10 }}>
          <button
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={() => nav(`/import/${topicId}`)}
          >
            <Icon name="upload" size={18} /> Импорт
          </button>
          <button
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={() => nav(`/triage/${topicId}`)}
          >
            <Icon name="check" size={18} /> Разметка
          </button>
        </div>

        {newCount > 0 && (
          <button
            className="btn btn-primary btn-block"
            style={{ marginBottom: 24 }}
            onClick={startLearning}
          >
            <Icon name="play" size={18} /> Начать обучение · {newCount} слов
          </button>
        )}

        {mounds.length > 0 && (
          <>
            <div className="section-label">Сопки темы</div>
            {mounds.map((m) => (
              <button
                key={m.id}
                className="card list-row"
                onClick={() =>
                  nav(m.status === 'building' ? `/tree/${m.id}` : `/session/${m.id}`)
                }
              >
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontWeight: 600 }}>
                    Сопка · {m.tree.wordIds.length} слов
                  </div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {m.status === 'building'
                      ? 'первичное обучение'
                      : m.status === 'done'
                        ? 'выучена'
                        : `шаг ${m.ebbinghausStep + 1}/${settings.ebbinghausSchedule.length}`}
                  </div>
                </div>
                <Icon name="chevron-right" size={20} color="var(--text-muted)" />
              </button>
            ))}
          </>
        )}

        {words.length > 0 && (
          <>
            <div className="section-label" style={{ marginTop: 20 }}>
              Слова ({words.length})
            </div>
            <div className="card" style={{ overflow: 'hidden' }}>
              {words.slice(0, 100).map((w) => (
                <div key={w.id} className="word-row">
                  <span style={{ fontWeight: 500 }}>{w.front}</span>
                  <span className="muted">{w.back}</span>
                  <span className={`word-dot word-${w.status}`} />
                </div>
              ))}
            </div>
          </>
        )}

        {words.length === 0 && (
          <div className="empty-state">
            <p>В теме пока нет слов.</p>
            <button
              className="btn btn-primary"
              onClick={() => nav(`/import/${topicId}`)}
            >
              <Icon name="upload" size={18} /> Импортировать слова
            </button>
          </div>
        )}
      </div>
    </>
  )
}
