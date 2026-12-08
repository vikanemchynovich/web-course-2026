import { isTask } from './tasks.js'

const TASKS_KEY = 'todo-react:tasks'
const MODE_KEY = 'todo-react:storage-mode'

/**
 * Читает задачи из localStorage. Если там пусто, данные испорчены
 * или хранилище недоступно (приватный режим) — возвращает пустой список.
 * @returns {import('./tasks.js').Task[]}
 */
export function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY)
    if (raw === null) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isTask) : []
  } catch {
    return []
  }
}

/**
 * Сохраняет задачи в localStorage. Ошибку записи (переполнение, запрет) молча пропускаем:
 * приложение продолжает работать, просто без сохранения.
 * @param {import('./tasks.js').Task[]} tasks
 */
export function saveTasks(tasks) {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
  } catch {
    // хранилище недоступно — ничего страшного
  }
}

/** Где хранить задачи: 'local' (в браузере) или 'server' (json-server). По умолчанию — в браузере */
export function loadStorageMode() {
  try {
    return localStorage.getItem(MODE_KEY) === 'server' ? 'server' : 'local'
  } catch {
    return 'local'
  }
}

/** @param {'local' | 'server'} mode */
export function saveStorageMode(mode) {
  try {
    localStorage.setItem(MODE_KEY, mode)
  } catch {
    // не сохранилось — при следующем запуске будет режим по умолчанию
  }
}
