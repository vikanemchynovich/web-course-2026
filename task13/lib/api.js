/**
 * Запросы к своему API (app/api/...) из клиентских компонентов.
 *
 * Адреса относительные: /api/transactions, без хоста и порта, как было у отдельного
 * Express-сервера. Страницы и API теперь в одном Next.js-проекте, на одном адресе,
 * и браузер сам подставит текущий хост. CORS больше не нужен.
 */

/** Ошибка запроса: текст для пользователя и HTTP-статус (0 — сервер не ответил вовсе) */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const options = { method, signal }
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(path, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error // запрос отменили сами — не ошибка
    throw new ApiError('Сервер не отвечает. Проверьте, что запущен npm run dev.', 0)
  }

  let data = null
  try {
    const text = await response.text()
    data = text ? JSON.parse(text) : null
  } catch (error) {
    if (error.name === 'AbortError') throw error
    // Пришёл не JSON (например, HTML-страница ошибки) — ниже сработает общий текст
  }

  if (!response.ok) {
    throw new ApiError(data?.error ?? `Сервер ответил ${response.status} ${response.statusText}`.trim(), response.status)
  }
  return data
}

/**
 * Фильтры → строка запроса: { type: 'expense', from: '2026-01-01' } → '?type=expense&from=2026-01-01'.
 * Отбор делает route handler: эти параметры превращаются в WHERE SQL-запроса.
 */
export function buildTransactionsQuery(filters = {}) {
  const params = new URLSearchParams()
  if (filters.categoryId) params.set('category_id', filters.categoryId)
  if (filters.type) params.set('type', filters.type)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  const query = params.toString()
  return query ? `?${query}` : ''
}

/** Сведения об API и хранилище (GET /api) */
export const getApiInfo = (signal) => request('/api', { signal })

export const getCategories = (signal) => request('/api/categories', { signal })
export const createCategory = (category) => request('/api/categories', { method: 'POST', body: category })

export const getTransactions = (filters, signal) => request(`/api/transactions${buildTransactionsQuery(filters)}`, { signal })
export const getTransaction = (id, signal) => request(`/api/transactions/${encodeURIComponent(id)}`, { signal })
export const createTransaction = (transaction) => request('/api/transactions', { method: 'POST', body: transaction })
export const updateTransaction = (id, transaction) =>
  request(`/api/transactions/${encodeURIComponent(id)}`, { method: 'PUT', body: transaction })
export const deleteTransaction = (id) => request(`/api/transactions/${encodeURIComponent(id)}`, { method: 'DELETE' })

/** Ошибку запроса превращаем в короткий заголовок и текст для пользователя */
export function describeError(error) {
  if (!(error instanceof ApiError)) {
    console.error(error) // ошибка в коде страницы — пригодится при отладке
    return { title: 'Что-то пошло не так', message: 'Попробуйте ещё раз или обновите страницу.' }
  }
  const titles = { 0: 'Нет связи с сервером', 400: 'Ошибка в данных (400)', 404: 'Не найдено (404)', 409: 'Уже существует (409)' }
  const title = titles[error.status] ?? (error.status >= 500 ? `Ошибка сервера (${error.status})` : `Ошибка ${error.status}`)
  return { title, message: error.message }
}
