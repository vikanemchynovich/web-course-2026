/**
 * settings.js — настройки интерфейса в localStorage: тема и последний фильтр.
 * Сами операции и категории сюда НЕ попадают — они хранятся только на сервере, в SQLite.
 */
import { isValidDate } from './validation.js'

const STORAGE_KEY = 'zen-money:settings'

export const EMPTY_FILTERS = Object.freeze({ type: '', categoryId: '', from: '', to: '' })

function systemTheme() {
  try {
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

/**
 * Из localStorage может прийти что угодно (старая версия, ручная правка в DevTools),
 * поэтому каждое поле проверяем и подставляем значение по умолчанию.
 */
function sanitizeFilters(raw) {
  const filters = { ...EMPTY_FILTERS }
  if (!raw || typeof raw !== 'object') return filters
  if (raw.type === 'income' || raw.type === 'expense') filters.type = raw.type
  if (/^\d+$/.test(String(raw.categoryId ?? ''))) filters.categoryId = String(raw.categoryId)
  if (isValidDate(raw.from)) filters.from = raw.from
  if (isValidDate(raw.to)) filters.to = raw.to
  return filters
}

export function loadSettings() {
  let saved = {}
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {}
  } catch {
    saved = {} // битый JSON или localStorage запрещён — начинаем с настроек по умолчанию
  }
  return {
    theme: saved.theme === 'dark' || saved.theme === 'light' ? saved.theme : systemTheme(),
    filters: sanitizeFilters(saved.filters),
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Приватный режим или переполнение — интерфейс работает и без сохранения настроек
  }
}
