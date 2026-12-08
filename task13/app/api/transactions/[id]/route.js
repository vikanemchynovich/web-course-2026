/**
 * /api/transactions/:id
 *   PUT    — обновить операцию целиком
 *   DELETE — удалить операцию
 *   GET    — одна операция (дополнительно: нужна странице редактирования /edit/[id])
 *
 * [id] в имени папки — динамический сегмент, как :id в Express. Его значение
 * приходит во втором аргументе: { params } — это Promise, поэтому await.
 */
import { connection } from 'next/server'
import { getDb } from '@/lib/db'
import { toPositiveInt, validateTransaction } from '@/lib/validation'
import { jsonError, readJson, serverError } from '@/lib/http'
import { categoryExists, findTransaction } from '@/lib/queries'

/** id из адреса: /api/transactions/abc → 400, а не поиск по «abc» */
async function readId(params) {
  const { id } = await params
  return toPositiveInt(id)
}

const BAD_ID = 'id в адресе должен быть целым положительным числом.'
const notFound = (id) => jsonError(404, `Операция с id ${id} не найдена.`)

export async function GET(request, { params }) {
  await connection()
  const id = await readId(params)
  if (id === null) return jsonError(400, BAD_ID)
  try {
    const transaction = findTransaction(id)
    return transaction ? Response.json(transaction) : notFound(id)
  } catch (error) {
    return serverError(error, 'получить операцию')
  }
}

export async function PUT(request, { params }) {
  const id = await readId(params)
  if (id === null) return jsonError(400, BAD_ID)

  try {
    if (!findTransaction(id)) return notFound(id)

    const { body, response } = await readJson(request)
    if (response) return response
    const { data, error } = validateTransaction(body)
    if (error) return jsonError(400, error)
    if (!categoryExists(data.category_id)) {
      return jsonError(400, `Категория с id ${data.category_id} не существует.`)
    }

    getDb()
      .prepare(
        `UPDATE transactions
         SET amount = @amount, category_id = @category_id, date = @date, comment = @comment
         WHERE id = @id`,
      )
      .run({ ...data, id })
    return Response.json(findTransaction(id))
  } catch (error) {
    return serverError(error, 'обновить операцию')
  }
}

export async function DELETE(request, { params }) {
  const id = await readId(params)
  if (id === null) return jsonError(400, BAD_ID)

  try {
    const existing = findTransaction(id)
    if (!existing) return notFound(id)

    getDb().prepare('DELETE FROM transactions WHERE id = ?').run(id)
    return Response.json({ message: `Операция с id ${id} удалена.`, deleted: existing })
  } catch (error) {
    return serverError(error, 'удалить операцию')
  }
}
