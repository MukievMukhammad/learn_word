import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db/db'
import { setWordStatus } from '../db/repo'
import type { Word } from '../db/schema'
import { AppHeader } from '../components/AppHeader'
import { Icon } from '../components/Icon'

export function Triage() {
  const { topicId } = useParams()
  const nav = useNavigate()
  const [queue, setQueue] = useState<Word[] | null>(null)
  const [i, setI] = useState(0)
  const [knownN, setKnownN] = useState(0)

  useEffect(() => {
    if (!topicId) return
    db.words
      .where({ topicId, status: 'new' })
      .toArray()
      .then((ws) => setQueue(ws))
  }, [topicId])

  if (!queue) return <div className="screen" />

  const total = queue.length
  const current = queue[i]
  const done = i >= total

  async function mark(known: boolean) {
    if (!current) return
    if (known) {
      await setWordStatus(current.id, 'known')
      setKnownN((n) => n + 1)
    }
    setI((v) => v + 1)
  }

  return (
    <>
      <AppHeader title="Знаю / учить" />
      <div className="screen triage" style={{ paddingTop: 4 }}>
        {total === 0 ? (
          <div className="empty-state">
            <p>Нет новых слов для разметки.</p>
            <button className="btn btn-primary" onClick={() => nav(-1)}>
              Назад
            </button>
          </div>
        ) : done ? (
          <div className="empty-state">
            <Icon name="check" size={40} color="var(--positive)" />
            <p style={{ marginTop: 12 }}>
              Готово. Отмечено «знаю»: {knownN}, к обучению: {total - knownN}.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => nav(`/topic/${topicId}`)}
            >
              К теме
            </button>
          </div>
        ) : (
          <>
            <div className="muted" style={{ textAlign: 'center', marginBottom: 16 }}>
              {i + 1} / {total}
            </div>
            <div className="card triage-card">
              <div className="triage-front">{current.front}</div>
              <div className="triage-back muted">{current.back}</div>
            </div>
            <p className="muted" style={{ textAlign: 'center', margin: '20px 0' }}>
              Уже знаете это слово?
            </p>
            <div className="row" style={{ gap: 12 }}>
              <button
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => mark(false)}
              >
                <Icon name="book" size={18} /> Учить
              </button>
              <button
                className="btn btn-positive"
                style={{ flex: 1 }}
                onClick={() => mark(true)}
              >
                <Icon name="check" size={18} /> Знаю
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
