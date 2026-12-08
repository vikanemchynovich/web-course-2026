/**
 * Роуты операций:
 *   GET    /transactions      — все операции; фильтры ?category_id=&type=&from=&to= (в SQL WHERE)
 *   POST   /transactions      — создать операцию
 *   PUT    /transactions/:id  — обновить операцию целиком
 *   DELETE /transactions/:id  — удалить операцию
 */
import { Router } from 'express'
import { db } from '../db.js'
import { toPositiveInt, validateTransaction, validateTransactionFilters } from '../validation.js'
import { sendError, sendServerError } from '../http.js'

export const transactionsRouter = Router()

// К операции сразу присоединяем название и тип категории — фронтенду не придётся искать их сам.
// Тип (доход/расход) хранится у категории, поэтому фильтр ?type= тоже работает через JOIN.
const SELECT_TRANSACTIONS = `
  SELECT t.id, t.amount, t.category_id, t.date, t.comment,
         c.name AS category_name, c.type AS type
  FROM transactions AS t
  JOIN categories AS c ON c.id = t.category_id`

const findTransaction = (id) => db.prepare(`${SELECT_TRANSACTIONS} WHERE t.id = ?`).get(id)
const categoryExists = (id) => Boolean(db.prepare('SELECT 1 FROM categories WHERE id = ?').get(id))

/** id из адреса: /transactions/abc → 400, а не поиск по «abc» */
function parseIdParam(req, res) {
  const id = toPositiveInt(req.params.id)
  if (id === null) sendError(res, 400, 'id в адресе должен быть целым положительным числом.')
  return id
}

transactionsRouter.get('/', (req, res) => {
  try {
    const { data: filters, error } = validateTransactionFilters(req.query)
    if (error) return sendError(res, 400, error)

    // Условия собираем из готовых кусков SQL, а значения передаём параметрами (@name) —
    // так фильтрует сама база, и подставить в запрос чужой SQL невозможно
    const conditions = []
    if (filters.categoryId !== undefined) conditions.push('t.category_id = @categoryId')
    if (filters.type !== undefined) conditions.push('c.type = @type')
    if (filters.from !== undefined) conditions.push('t.date >= @from')
    if (filters.to !== undefined) conditions.push('t.date <= @to')

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const rows = db.prepare(`${SELECT_TRANSACTIONS} ${where} ORDER BY t.date DESC, t.id DESC`).all(filters)
    res.json(rows)
  } catch (error) {
    sendServerError(res, error, 'получить операции')
  }
})

transactionsRouter.post('/', (req, res) => {
  try {
    const { data, error } = validateTransaction(req.body)
    if (error) return sendError(res, 400, error)
    if (!categoryExists(data.category_id)) {
      return sendError(res, 400, `Категория с id ${data.category_id} не существует.`)
    }

    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO transactions (amount, category_id, date, comment)
         VALUES (@amount, @category_id, @date, @comment)`,
      )
      .run(data)
    res.status(201).json(findTransaction(lastInsertRowid))
  } catch (error) {
    sendServerError(res, error, 'создать операцию')
  }
})

transactionsRouter.put('/:id', (req, res) => {
  try {
    const id = parseIdParam(req, res)
    if (id === null) return
    if (!findTransaction(id)) return sendError(res, 404, `Операция с id ${id} не найдена.`)

    const { data, error } = validateTransaction(req.body)
    if (error) return sendError(res, 400, error)
    if (!categoryExists(data.category_id)) {
      return sendError(res, 400, `Категория с id ${data.category_id} не существует.`)
    }

    db.prepare(
      `UPDATE transactions
       SET amount = @amount, category_id = @category_id, date = @date, comment = @comment
       WHERE id = @id`,
    ).run({ ...data, id })
    res.json(findTransaction(id))
  } catch (error) {
    sendServerError(res, error, 'обновить операцию')
  }
})

transactionsRouter.delete('/:id', (req, res) => {
  try {
    const id = parseIdParam(req, res)
    if (id === null) return

    const existing = findTransaction(id)
    if (!existing) return sendError(res, 404, `Операция с id ${id} не найдена.`)

    db.prepare('DELETE FROM transactions WHERE id = ?').run(id)
    res.json({ message: `Операция с id ${id} удалена.`, deleted: existing })
  } catch (error) {
    sendServerError(res, error, 'удалить операцию')
  }
})
