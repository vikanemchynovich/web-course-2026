/**
 * Проверка входных данных. Сервер не доверяет клиенту: всё, что пришло
 * в теле запроса, в адресе или в query-параметрах, проверяется здесь.
 *
 * Каждая функция возвращает либо { data } — готовые к записи значения,
 * либо { error } — текст ошибки для ответа 400.
 */

export const TYPES = ['income', 'expense']
const MAX_AMOUNT = 1_000_000_000
const MAX_COMMENT_LENGTH = 500
const MAX_NAME_LENGTH = 50

/** Положительное целое из строки или числа: '5' → 5; 'abc', '1.5', '-2' → null */
export function toPositiveInt(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+$/.test(text)) return null
  const number = Number(text)
  return Number.isSafeInteger(number) && number > 0 ? number : null
}

/** Дата строго в формате YYYY-MM-DD и реально существующая (не 2026-02-30) */
export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Символ «�» (U+FFFD) появляется, когда тело пришло не в UTF-8 (например, curl.exe на Windows
 * отправил кириллицу в кодировке Windows-1251) и express.json() не смог прочитать буквы.
 * Такой текст не сохраняем: в базе остались бы знаки вопроса вместо названия.
 */
function hasBrokenEncoding(text) {
  return text.includes('�')
}

const ENCODING_ERROR = (field) =>
  `Поле ${field} пришло в неверной кодировке: вместо букв символы «�». Отправляйте тело запроса в UTF-8.`

const BODY_ERROR = 'Ожидается JSON-объект в теле запроса (заголовок Content-Type: application/json).'

/**
 * Тело запроса для POST и PUT /transactions.
 * Существование категории проверяется отдельно, запросом к базе (в роуте).
 */
export function validateTransaction(body) {
  if (!isPlainObject(body)) return { error: BODY_ERROR }
  const { amount, category_id: categoryId, date, comment } = body

  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return { error: 'Поле amount обязательно и должно быть числом.' }
  }
  if (amount <= 0) return { error: 'Поле amount должно быть больше 0.' }
  if (amount > MAX_AMOUNT) return { error: `Поле amount не может быть больше ${MAX_AMOUNT}.` }
  if (Math.abs(Math.round(amount * 100) - amount * 100) > 1e-6) {
    return { error: 'В поле amount не больше двух знаков после точки (копейки).' }
  }

  if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
    return { error: 'Поле category_id обязательно и должно быть целым положительным числом.' }
  }

  if (!isValidDate(date)) {
    return { error: 'Поле date обязательно, формат YYYY-MM-DD (например, 2026-12-08).' }
  }

  if (comment !== undefined && comment !== null && typeof comment !== 'string') {
    return { error: 'Поле comment должно быть строкой.' }
  }
  const cleanComment = typeof comment === 'string' ? comment.trim() : ''
  if (hasBrokenEncoding(cleanComment)) return { error: ENCODING_ERROR('comment') }
  if (cleanComment.length > MAX_COMMENT_LENGTH) {
    return { error: `Поле comment не длиннее ${MAX_COMMENT_LENGTH} символов.` }
  }

  return {
    data: {
      amount: Math.round(amount * 100) / 100,
      category_id: categoryId,
      date,
      comment: cleanComment === '' ? null : cleanComment,
    },
  }
}

/** Тело запроса для POST /categories */
export function validateCategory(body) {
  if (!isPlainObject(body)) return { error: BODY_ERROR }
  const { name, type } = body

  if (typeof name !== 'string' || name.trim() === '') {
    return { error: 'Поле name обязательно и должно быть непустой строкой.' }
  }
  if (hasBrokenEncoding(name)) return { error: ENCODING_ERROR('name') }
  if (name.trim().length > MAX_NAME_LENGTH) {
    return { error: `Поле name не длиннее ${MAX_NAME_LENGTH} символов.` }
  }
  if (!TYPES.includes(type)) {
    return { error: 'Поле type обязательно: "income" (доход) или "expense" (расход).' }
  }
  return { data: { name: name.trim(), type } }
}

/**
 * Query-параметры GET /transactions: ?category_id=&type=&from=&to=
 * Параметры необязательны; лишние (неизвестные) игнорируются.
 */
export function validateTransactionFilters(query) {
  const filters = {}

  if (query.category_id !== undefined) {
    const categoryId = toPositiveInt(query.category_id)
    if (categoryId === null) return { error: 'Параметр category_id должен быть целым положительным числом.' }
    filters.categoryId = categoryId
  }
  if (query.type !== undefined) {
    if (!TYPES.includes(query.type)) return { error: 'Параметр type: "income" или "expense".' }
    filters.type = query.type
  }
  if (query.from !== undefined) {
    if (!isValidDate(query.from)) return { error: 'Параметр from: дата в формате YYYY-MM-DD.' }
    filters.from = query.from
  }
  if (query.to !== undefined) {
    if (!isValidDate(query.to)) return { error: 'Параметр to: дата в формате YYYY-MM-DD.' }
    filters.to = query.to
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    return { error: 'Параметр from не может быть позже to.' }
  }
  return { data: filters }
}
