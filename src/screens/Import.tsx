import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db/db'
import { addWords } from '../db/repo'
import { AppHeader } from '../components/AppHeader'
import {
  detectSeparator,
  parseImport,
  filterAgainstExisting,
  SEPARATOR_LABEL,
  type Separator,
} from '../domain/import'

const SEPARATORS: Separator[] = ['tab', 'space', 'comma', 'dash', 'semicolon']

export function Import() {
  const { topicId } = useParams()
  const nav = useNavigate()
  const [text, setText] = useState('')
  const [manualSep, setManualSep] = useState<Separator | null>(null)

  const topic = useLiveQuery(
    async () => (topicId ? db.topics.get(topicId) : undefined),
    [topicId],
  )
  const existingFronts = useLiveQuery(async () => {
    if (!topicId) return []
    const ws = await db.words.where('topicId').equals(topicId).toArray()
    return ws.map((w) => w.front)
  }, [topicId])

  const auto = useMemo(() => (text ? detectSeparator(text) : 'tab'), [text])
  const sep = manualSep ?? auto

  const preview = useMemo(() => {
    if (!text.trim()) return null
    const parsed = parseImport(text, sep)
    const { toAdd, duplicatesAgainstTopic } = filterAgainstExisting(
      parsed.pairs,
      existingFronts ?? [],
    )
    return { parsed, toAdd, duplicatesAgainstTopic }
  }, [text, sep, existingFronts])

  async function doImport() {
    if (!topicId || !preview) return
    await addWords(topicId, preview.toAdd)
    nav(`/topic/${topicId}`)
  }

  return (
    <>
      <AppHeader title={`Импорт · ${topic?.name ?? ''}`} />
      <div className="screen" style={{ paddingTop: 4 }}>
        <label className="label">
          Вставьте строки «слово — перевод — ассоциация», по одной на строку (ассоциация необязательна)
        </label>
        <textarea
          className="field"
          autoFocus
          placeholder={'hola\tпривет\ncasa\tдом\n...'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="section-label" style={{ marginTop: 16 }}>
          Разделитель
        </div>
        <div className="chips">
          {SEPARATORS.map((s) => (
            <button
              key={s}
              className={'chip' + (s === sep ? ' chip-active' : '')}
              onClick={() => setManualSep(s)}
            >
              {SEPARATOR_LABEL[s]}
              {s === auto && manualSep === null ? ' · авто' : ''}
            </button>
          ))}
        </div>

        {preview && (
          <div className="card" style={{ padding: 16, marginTop: 20 }}>
            <div className="preview-row">
              <span className="dot dot-done" />
              <span>Распознано пар</span>
              <span className="num preview-n">{preview.parsed.pairs.length}</span>
            </div>
            {preview.parsed.pairs.some((p) => p.hint) && (
              <div className="preview-row">
                <span className="dot" style={{ background: 'var(--warn)' }} />
                <span>С ассоциациями</span>
                <span className="num preview-n">
                  {preview.parsed.pairs.filter((p) => p.hint).length}
                </span>
              </div>
            )}
            <div className="preview-row">
              <span className="dot" style={{ background: 'var(--warn)' }} />
              <span>Строк не разобрано</span>
              <span className="num preview-n">{preview.parsed.brokenLines.length}</span>
            </div>
            <div className="preview-row">
              <span className="dot" style={{ background: 'var(--text-muted)' }} />
              <span>Дублей (пропустим)</span>
              <span className="num preview-n">
                {preview.parsed.duplicatesWithinInput + preview.duplicatesAgainstTopic}
              </span>
            </div>
            <div
              className="preview-row"
              style={{ borderTop: '1px solid var(--border-default)', paddingTop: 10, marginTop: 6 }}
            >
              <span className="dot dot-active" />
              <strong>Добавим в тему</strong>
              <span className="num preview-n" style={{ color: 'var(--accent)' }}>
                {preview.toAdd.length}
              </span>
            </div>
          </div>
        )}

        <button
          className="btn btn-primary btn-block"
          style={{ marginTop: 20 }}
          disabled={!preview || preview.toAdd.length === 0}
          onClick={doImport}
        >
          Добавить {preview?.toAdd.length ?? 0} слов
        </button>
      </div>
    </>
  )
}
