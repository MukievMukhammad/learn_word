// Репозиторий: доступ к данным поверх Dexie. Без React/UI-логики.

import { db, uid, ensureSettings } from './db'
import {
  type Word,
  type Topic,
  type Mound,
  type MoundNode,
  type Settings,
  type WordStatus,
} from './schema'
import { type ParsedPair } from '../domain/import'
import { buildTree, nextNode } from '../domain/tree'

// ── Темы ──────────────────────────────────────────────────────────────────
export async function listTopics(): Promise<Topic[]> {
  return db.topics.orderBy('createdAt').toArray()
}

export async function createTopic(name: string): Promise<Topic> {
  const topic: Topic = { id: uid('t_'), name: name.trim(), createdAt: Date.now() }
  await db.topics.put(topic)
  return topic
}

export async function renameTopic(id: string, name: string): Promise<void> {
  await db.topics.update(id, { name: name.trim() })
}

export async function deleteTopic(id: string): Promise<void> {
  await db.transaction('rw', db.topics, db.words, db.mounds, async () => {
    await db.words.where('topicId').equals(id).delete()
    await db.mounds.where('topicId').equals(id).delete()
    await db.topics.delete(id)
  })
}

// ── Слова ─────────────────────────────────────────────────────────────────
export async function listWords(topicId: string): Promise<Word[]> {
  return db.words.where('topicId').equals(topicId).toArray()
}

export async function wordsByStatus(
  topicId: string,
  status: WordStatus,
): Promise<Word[]> {
  return db.words.where({ topicId, status }).toArray()
}

export async function addWords(
  topicId: string,
  pairs: ParsedPair[],
): Promise<number> {
  const now = Date.now()
  const rows: Word[] = pairs.map((p, i) => ({
    id: uid('w_'),
    topicId,
    front: p.front,
    back: p.back,
    ...(p.hint ? { hint: p.hint } : {}),
    status: 'new',
    createdAt: now + i,
  }))
  await db.words.bulkPut(rows)
  return rows.length
}

export async function setWordStatus(
  id: string,
  status: WordStatus,
): Promise<void> {
  await db.words.update(id, { status })
}

export async function setWordHint(id: string, hint: string): Promise<void> {
  await db.words.update(id, { hint: hint.trim() || undefined })
}

export async function setWordStatuses(
  updates: { id: string; status: WordStatus }[],
): Promise<void> {
  await db.transaction('rw', db.words, async () => {
    for (const u of updates) await db.words.update(u.id, { status: u.status })
  })
}

// ── Сопки ─────────────────────────────────────────────────────────────────
export async function listMounds(topicId?: string): Promise<Mound[]> {
  if (topicId) return db.mounds.where('topicId').equals(topicId).toArray()
  return db.mounds.toArray()
}

export async function getMound(id: string): Promise<Mound | undefined> {
  return db.mounds.get(id)
}

export async function saveMound(mound: Mound): Promise<void> {
  await db.mounds.put(mound)
}

/** Создаёт сопку из слов темы со статусом new: строит дерево и помечает слова learning. */
export async function createMound(
  topicId: string,
  settings: Settings,
): Promise<Mound | null> {
  const newWords = await wordsByStatus(topicId, 'new')
  if (newWords.length === 0) return null
  const wordIds = newWords.map((w) => w.id)
  const tree: MoundNode = buildTree(
    wordIds,
    settings.groupSize,
    settings.mergeFactor,
  )
  const cursor = nextNode(tree)
  const mound: Mound = {
    id: uid('m_'),
    topicId,
    tree,
    cursorNodeId: cursor?.id ?? null,
    ebbinghausStep: -1,
    nextDueAt: null,
    status: 'building',
    createdAt: Date.now(),
  }
  await db.transaction('rw', db.words, db.mounds, async () => {
    for (const id of wordIds) await db.words.update(id, { status: 'learning' })
    await db.mounds.put(mound)
  })
  return mound
}

// ── Настройки ───────────────────────────────────────────────────────────────
export async function getSettings(): Promise<Settings> {
  return ensureSettings()
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await ensureSettings()
  const next: Settings = { ...current, ...patch, id: 'singleton' }
  await db.settings.put(next)
  return next
}
