/**
 * Все запросы к локальному json-server (npm run server → http://localhost:3001).
 * Задачи лежат в db.json в коллекции «todos».
 */

export const SERVER_URL = 'http://localhost:3001'
const TODOS_URL = `${SERVER_URL}/todos`

/** Ошибка работы с сервером с понятным пользователю текстом */
export class ServerError extends Error {
  constructor(message, { status = null, cause } = {}) {
    super(message, { cause })
    this.name = 'ServerError'
    this.status = status
  }
}

/**
 * Общая обёртка над fetch: проверка response.ok, разбор JSON, понятные тексты ошибок.
 * Отмену запроса (AbortError) пробрасываем как есть: это не ошибка, а «ответ больше не нужен».
 */
async function request(url, { method = 'GET', body, signal } = {}) {
  try {
    const response = await fetch(url, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok) {
      throw new ServerError(`json-server ответил ошибкой ${response.status}.`, { status: response.status })
    }
    const text = await response.text()
    return text === '' ? null : JSON.parse(text)
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof ServerError) throw error
    if (error instanceof SyntaxError) {
      throw new ServerError('json-server прислал некорректный ответ.', { cause: error })
    }
    throw new ServerError(`Нет связи с json-server (${SERVER_URL}). Запустите его командой npm run server.`, {
      cause: error,
    })
  }
}

/**
 * Список задач с фильтром и сортировкой на стороне сервера.
 * @param {Record<string, string | number | boolean>} params  Например { completed: false, _sort: '-createdAt' }
 * @param {AbortSignal} [signal]
 * @returns {Promise<import('../utils/tasks.js').Task[]>}
 */
export async function fetchTodos(params = {}, signal) {
  const query = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]))
  const data = await request(query.size > 0 ? `${TODOS_URL}?${query}` : TODOS_URL, { signal })
  if (!Array.isArray(data)) throw new ServerError('json-server прислал данные в неожиданном формате.')
  // json-server 1.0 выдаёт id строками, старые версии — числами; приводим к строке, как у задач в браузере
  return data.map((task) => ({ ...task, id: String(task.id) }))
}

/**
 * Создать задачу. id назначает сервер, поэтому свой id не отправляем.
 * @param {Omit<import('../utils/tasks.js').Task, 'id'>} task
 */
export async function createTodo(task) {
  return request(TODOS_URL, { method: 'POST', body: task })
}

/**
 * Изменить поля задачи (PATCH меняет только переданные поля).
 * @param {string} id
 * @param {Partial<import('../utils/tasks.js').Task>} changes
 */
export async function updateTodo(id, changes) {
  return request(`${TODOS_URL}/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes })
}

/** @param {string} id */
export async function deleteTodo(id) {
  return request(`${TODOS_URL}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
