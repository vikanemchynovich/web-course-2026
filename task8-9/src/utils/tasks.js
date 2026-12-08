/**
 * Одна задача.
 * @typedef {Object} Task
 * @property {string} id         Уникальный идентификатор (используется как key в списке)
 * @property {string} text       Текст задачи
 * @property {boolean} completed Выполнена ли задача
 * @property {number} createdAt  Время добавления, мс с 1970 года (для сортировки по дате)
 * @property {string} [sourceId] Только у задач, загруженных с JSONPlaceholder: «jp-<id>», чтобы не добавлять их повторно
 */

export const MAX_TASK_LENGTH = 200

let idCounter = 0

/** Уникальный id: время + счётчик + случайный хвост. Не повторяется даже при быстром добавлении подряд */
export function makeId() {
  idCounter += 1
  return `${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

/**
 * Создаёт новую задачу.
 * @param {string} text
 * @param {boolean} completed
 * @returns {Task}
 */
export function createTask(text, completed = false) {
  return { id: makeId(), text: text.trim(), completed, createdAt: Date.now() }
}

/**
 * Задача для отправки на json-server: без id (его назначает сервер).
 * @param {Task} task
 */
export function toServerTask(task) {
  const { text, completed, createdAt, sourceId } = task
  return sourceId ? { text, completed, createdAt, sourceId } : { text, completed, createdAt }
}

/**
 * Проверяет текст новой задачи. Возвращает текст ошибки или пустую строку.
 * @param {string} text
 */
export function validateTaskText(text) {
  const trimmed = text.trim()
  if (trimmed === '') return 'Введите текст задачи: пустую задачу добавить нельзя.'
  if (trimmed.length > MAX_TASK_LENGTH) return `Не длиннее ${MAX_TASK_LENGTH} символов.`
  return ''
}

/**
 * Счётчики для Stats.
 * @param {Task[]} tasks
 */
export function countTasks(tasks) {
  const completed = tasks.filter((task) => task.completed).length
  return { total: tasks.length, active: tasks.length - completed, completed }
}

function isSameTask(a, b) {
  return (
    a.id === b.id &&
    a.text === b.text &&
    a.completed === b.completed &&
    a.createdAt === b.createdAt &&
    a.sourceId === b.sourceId
  )
}

/**
 * Свежий список с сервера всегда состоит из новых объектов, даже если ничего не изменилось.
 * Тогда memo в TodoItem не помог бы: каждая задача перерисовывалась бы после каждого запроса.
 * Поэтому для неизменившихся задач берём прежние объекты, а если не изменилось вообще ничего,
 * возвращаем прежний массив целиком.
 * @param {Task[]} prev
 * @param {Task[]} next
 * @returns {Task[]}
 */
export function reuseUnchanged(prev, next) {
  const prevById = new Map(prev.map((task) => [task.id, task]))
  const merged = next.map((task) => {
    const old = prevById.get(task.id)
    return old && isSameTask(old, task) ? old : task
  })
  const nothingChanged = merged.length === prev.length && merged.every((task, index) => task === prev[index])
  return nothingChanged ? prev : merged
}

/** Похоже ли значение на задачу: пригодится при чтении из localStorage и ответов сервера */
export function isTask(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    typeof value.completed === 'boolean' &&
    typeof value.createdAt === 'number'
  )
}
