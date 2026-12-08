const TODOS_URL = 'https://jsonplaceholder.typicode.com/todos'

/**
 * Загружает примеры задач с JSONPlaceholder и приводит их к нашему формату.
 * sourceId «jp-<id>» нужен, чтобы повторная загрузка не создавала дублей
 * (в режиме «В браузере» он же служит id задачи, на сервере id назначает json-server).
 * @param {number} limit Сколько задач взять
 * @returns {Promise<import('../utils/tasks.js').Task[]>}
 */
export async function fetchExampleTodos(limit = 10) {
  let response
  try {
    response = await fetch(`${TODOS_URL}?_limit=${limit}`)
  } catch (error) {
    throw new Error('Не удалось связаться с JSONPlaceholder. Проверьте интернет.', { cause: error })
  }

  if (!response.ok) {
    throw new Error(`JSONPlaceholder ответил ошибкой ${response.status}.`)
  }

  const data = await response.json()
  if (!Array.isArray(data)) {
    throw new Error('JSONPlaceholder прислал данные в неожиданном формате.')
  }

  const now = Date.now()
  return data.map((todo, index) => ({
    id: `jp-${todo.id}`,
    sourceId: `jp-${todo.id}`,
    text: String(todo.title),
    completed: Boolean(todo.completed),
    // Чуть разное время, чтобы «по дате добавления» сохранялся порядок из API
    createdAt: now + index,
  }))
}
