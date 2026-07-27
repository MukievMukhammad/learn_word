import { create } from 'zustand'
import { type Settings, DEFAULT_SETTINGS } from '../db/schema'
import { getSettings, saveSettings } from '../db/repo'

interface AppState {
  settings: Settings
  settingsLoaded: boolean
  loadSettings: () => Promise<void>
  updateSettings: (patch: Partial<Settings>) => Promise<void>
}

/** Глобальный store: держит настройки, синхронизируясь с Dexie.
 *  Реактивные списки (темы, слова, сопки) компоненты читают через useLiveQuery. */
export const useStore = create<AppState>((set) => ({
  settings: DEFAULT_SETTINGS,
  settingsLoaded: false,
  loadSettings: async () => {
    const settings = await getSettings()
    set({ settings, settingsLoaded: true })
  },
  updateSettings: async (patch) => {
    const settings = await saveSettings(patch)
    set({ settings })
  },
}))
