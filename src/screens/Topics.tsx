import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { db } from '../db/db'
import { createTopic } from '../db/repo'
import { Icon } from '../components/Icon'

export function Topics() {
  const nav = useNavigate()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')

  const topics = useLiveQuery(async () => {
    const list = await db.topics.orderBy('createdAt').toArray()
    return Promise.all(
      list.map(async (t) => ({
        ...t,
        total: await db.words.where('topicId').equals(t.id).count(),
        learning: await db.words.where({ topicId: t.id, status: 'learning' }).count(),
      })),
    )
  }, [])

  async function add() {
    const n = name.trim()
    if (!n) return
    const t = await createTopic(n)
    setName('')
    setAdding(false)
    nav(`/topic/${t.id}`)
  }

  return (
    <div className="screen">
      <div className="spread" style={{ marginBottom: 20 }}>
        <div className="screen-title">Темы</div>
        <button
          className="icon-btn"
          style={{ border: '1px solid var(--border-default)' }}
          aria-label="Новая тема"
          onClick={() => setAdding((v) => !v)}
        >
          <Icon name="plus" size={22} color="var(--accent)" />
        </button>
      </div>

      {adding && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <input
            className="field"
            autoFocus
            placeholder="Название темы, например «Дом»"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <div className="row" style={{ marginTop: 12, gap: 8 }}>
            <button className="btn btn-primary" onClick={add}>
              Создать
            </button>
            <button className="btn btn-ghost" onClick={() => setAdding(false)}>
              Отмена
            </button>
          </div>
        </div>
      )}

      {topics && topics.length === 0 && !adding && (
        <div className="empty-state">
          <p>Создайте первую тему и импортируйте в неё слова.</p>
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            <Icon name="plus" size={18} /> Новая тема
          </button>
        </div>
      )}

      {topics?.map((t) => (
        <button
          key={t.id}
          className="card list-row"
          onClick={() => nav(`/topic/${t.id}`)}
        >
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{t.name}</div>
            <div className="muted" style={{ fontSize: 13 }}>
              {t.total} слов{t.learning ? ` · ${t.learning} в работе` : ''}
            </div>
          </div>
          <Icon name="chevron-right" size={20} color="var(--text-muted)" />
        </button>
      ))}
    </div>
  )
}
