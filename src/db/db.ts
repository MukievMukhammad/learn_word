import Dexie, { type Table } from 'dexie'
import {
  type Word,
  type Topic,
  type Mound,
  type Settings,
  DEFAULT_SETTINGS,
} from './schema'

export class WordDB extends Dexie {
  topics!: Table<Topic, string>
  words!: Table<Word, string>
  mounds!: Table<Mound, string>
  settings!: Table<Settings, string>

  constructor() {
    super('learn-word')
    this.version(1).stores({
      topics: 'id, createdAt',
      words: 'id, topicId, status, [topicId+status]',
      mounds: 'id, topicId, status, nextDueAt',
      settings: 'id',
    })
  }
}

export const db = new WordDB()

/** Сидирует дефолтные настройки при первом запуске. */
export async function ensureSettings(): Promise<Settings> {
  const existing = await db.settings.get('singleton')
  if (existing) return existing
  await db.settings.put(DEFAULT_SETTINGS)
  return DEFAULT_SETTINGS
}

export function uid(prefix = ''): string {
  const rand = Math.random().toString(36).slice(2, 10)
  return `${prefix}${Date.now().toString(36)}${rand}`
}
