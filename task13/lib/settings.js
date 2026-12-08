/**
 * Настройки интерфейса в localStorage: тема и последний фильтр.
 * Операции и категории сюда НЕ попадают — они только на сервере, в SQLite.
 *
 * Компоненты читают настройки хуком useSettings() на основе useSyncExternalStore.
 * На сервере localStorage нет, поэтому там используются значения по умолчанию (SERVER_SETTINGS).
 * После загрузки в браузере React сам перерисует компонент с сохранёнными значениями,
 * без ошибок гидратации и без setState внутри useEffect.
 */
import { useSyncExternalStore } from 'react'
import { isValidDate } from './formValidation'

const STORAGE_KEY = 'zen-money:settings'

export const EMPTY_FILTERS = Object.freeze({ type: '', categoryId: '', from: '', to: '' })
const SERVER_SETTINGS = Object.freeze({ theme: null, filters: EMPTY_FILTERS })

const listeners = new Set()
let memoryRaw = null // запасное хранилище, если localStorage недоступен
let cachedRaw
let cachedSettings = SERVER_SETTINGS

function readRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return memoryRaw
  }
}

function systemTheme() {
  try {
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

/** Из localStorage может прийти что угодно (ручная правка, старая версия) — проверяем каждое поле */
function sanitize(raw) {
  let saved = {}
  try {
    saved = JSON.parse(raw ?? '{}') ?? {}
  } catch {
    saved = {}
  }
  const filters = { ...EMPTY_FILTERS }
  const source = saved.filters && typeof saved.filters === 'object' ? saved.filters : {}
  if (source.type === 'income' || source.type === 'expense') filters.type = source.type
  if (/^\d+$/.test(String(source.categoryId ?? ''))) filters.categoryId = String(source.categoryId)
  if (isValidDate(source.from)) filters.from = source.from
  if (isValidDate(source.to)) filters.to = source.to
  return {
    theme: saved.theme === 'dark' || saved.theme === 'light' ? saved.theme : systemTheme(),
    filters,
  }
}

/** Снимок настроек. Пока строка в хранилище не менялась, возвращаем тот же объект — так требует useSyncExternalStore */
function getSnapshot() {
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedSettings = sanitize(raw)
  }
  return cachedSettings
}

const getServerSnapshot = () => SERVER_SETTINGS

function subscribe(listener) {
  listeners.add(listener)
  window.addEventListener('storage', listener) // изменения из другой вкладки
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useSettings() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

/** Сохранить часть настроек: updateSettings({ theme: 'dark' }) */
export function updateSettings(patch) {
  const raw = JSON.stringify({ ...getSnapshot(), ...patch })
  try {
    localStorage.setItem(STORAGE_KEY, raw)
  } catch {
    memoryRaw = raw // приватный режим — настройки живут до перезагрузки страницы
  }
  for (const listener of listeners) listener()
}
