/**
 * api.js — все запросы к серверу Zen-Money (Express + SQLite из папки server/).
 * Здесь только сеть: fetch, разбор ответа и превращение ошибок сервера в ApiError.
 * Отрисовкой этот модуль не занимается.
 */

export const API_URL = 'http://localhost:3001'

/** Ошибка запроса: текст для пользователя и HTTP-статус (0 — сервер не ответил вовсе) */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * Общая функция запроса. Возвращает разобранный JSON или бросает ApiError.
 * Сервер на любую ошибку отвечает телом { "error": "текст" } — этот текст и показываем пользователю.
 */
async function request(path, { method = 'GET', body, signal } = {}) {
  const options = { method, signal }
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch (error) {
    // Запрос отменили сами (сменился фильтр) — это не ошибка, пусть вызывающий код решит, что делать
    if (error.name === 'AbortError') throw error
    // fetch падает без ответа, только если сервер недоступен (не запущен, другой порт, нет сети)
    throw new ApiError(`Сервер ${API_URL} не отвечает. Запустите его: cd server && npm start`, 0)
  }

  let data = null
  try {
    const text = await response.text()
    data = text ? JSON.parse(text) : null
  } catch (error) {
    if (error.name === 'AbortError') throw error
    // Сервер прислал не JSON — оставляем data = null, ниже сработает общий текст ошибки
  }

  if (!response.ok) {
    const message = data?.error ?? `Сервер ответил ${response.status} ${response.statusText}`.trim()
    throw new ApiError(message, response.status)
  }
  return data
}

/**
 * Фильтры → строка запроса для GET /transactions.
 * Пустые значения не отправляем: { type: 'expense', from: '2026-01-01', to: '' } → '?type=expense&from=2026-01-01'.
 * Сам отбор делает сервер — эти параметры превращаются у него в условия WHERE.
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

/* ---------- Категории ---------- */

export function getCategories() {
  return request('/categories')
}

/** category: { name, type } */
export function createCategory(category) {
  return request('/categories', { method: 'POST', body: category })
}

/* ---------- Операции ---------- */

/** filters: { categoryId, type, from, to }; signal — чтобы отменить устаревший запрос */
export function getTransactions(filters, signal) {
  return request(`/transactions${buildTransactionsQuery(filters)}`, { signal })
}

/** transaction: { amount, category_id, date, comment } */
export function createTransaction(transaction) {
  return request('/transactions', { method: 'POST', body: transaction })
}

export function updateTransaction(id, transaction) {
  return request(`/transactions/${encodeURIComponent(id)}`, { method: 'PUT', body: transaction })
}

export function deleteTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
