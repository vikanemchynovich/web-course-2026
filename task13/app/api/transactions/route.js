/**
 * /api/transactions
 *   GET  — операции; фильтры ?category_id=&type=&from=&to= превращаются в WHERE SQL-запроса
 *   POST — создать операцию { amount, category_id, date, comment }
 */
import { connection } from 'next/server'
import { getDb } from '@/lib/db'
import { validateTransaction, validateTransactionFilters } from '@/lib/validation'
import { jsonError, readJson, serverError } from '@/lib/http'
import { SELECT_TRANSACTIONS, categoryExists, findTransaction } from '@/lib/queries'

export async function GET(request) {
  await connection() // данные из базы — только по настоящему запросу, не при сборке
  try {
    // В Express фильтры лежали в req.query, здесь — в searchParams адреса запроса
    const { searchParams } = request.nextUrl
    const query = Object.fromEntries(searchParams)
    const { data: filters, error } = validateTransactionFilters(query)
    if (error) return jsonError(400, error)

    // Условия — готовые куски SQL, значения — параметрами (@name): фильтрует сама база,
    // и подставить в запрос чужой SQL невозможно
    const conditions = []
    if (filters.categoryId !== undefined) conditions.push('t.category_id = @categoryId')
    if (filters.type !== undefined) conditions.push('c.type = @type')
    if (filters.from !== undefined) conditions.push('t.date >= @from')
    if (filters.to !== undefined) conditions.push('t.date <= @to')

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const rows = getDb().prepare(`${SELECT_TRANSACTIONS} ${where} ORDER BY t.date DESC, t.id DESC`).all(filters)
    return Response.json(rows)
  } catch (error) {
    return serverError(error, 'получить операции')
  }
}

export async function POST(request) {
  const { body, response } = await readJson(request)
  if (response) return response

  try {
    const { data, error } = validateTransaction(body)
    if (error) return jsonError(400, error)
    if (!categoryExists(data.category_id)) {
      return jsonError(400, `Категория с id ${data.category_id} не существует.`)
    }

    const { lastInsertRowid } = getDb()
      .prepare(
        `INSERT INTO transactions (amount, category_id, date, comment)
         VALUES (@amount, @category_id, @date, @comment)`,
      )
      .run(data)
    return Response.json(findTransaction(lastInsertRowid), { status: 201 })
  } catch (error) {
    return serverError(error, 'создать операцию')
  }
}
