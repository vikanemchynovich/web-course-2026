/**
 * Одна задача.
 * @typedef {Object} Task
 * @property {string} id         Уникальный идентификатор (используется как key в списке)
 * @property {string} text       Текст задачи
 * @property {boolean} completed Выполнена ли задача
 * @property {number} createdAt  Время добавления, мс с 1970 года (для сортировки по дате)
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
