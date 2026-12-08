/**
 * /api/categories
 *   GET  — все категории
 *   POST — создать категорию { name, type }
 *
 * В Express это были categoriesRouter.get('/') и categoriesRouter.post('/').
 * В Next.js метод HTTP — это просто имя экспортируемой функции.
 */
import { connection } from 'next/server'
import { getDb } from '@/lib/db'
import { validateCategory } from '@/lib/validation'
import { jsonError, readJson, serverError } from '@/lib/http'

export async function GET() {
  // better-sqlite3 синхронный, и Next.js мог бы выполнить этот запрос ещё при сборке
  // и навсегда отдавать тот список. connection() говорит: ждать настоящего запроса.
  await connection()
  try {
    const categories = getDb().prepare('SELECT id, name, type FROM categories ORDER BY type, name').all()
    return Response.json(categories)
  } catch (error) {
    return serverError(error, 'получить категории')
  }
}

export async function POST(request) {
  const { body, response } = await readJson(request)
  if (response) return response

  try {
    const { data, error } = validateCategory(body)
    if (error) return jsonError(400, error)

    // Дубликат («Еда» расход дважды) — 409. Регистр сравниваем в JavaScript:
    // lower() в SQLite понимает только латиницу, «Кафе» и «кафе» для него разные
    const db = getDb()
    const sameType = db.prepare('SELECT id, name FROM categories WHERE type = ?').all(data.type)
    const wanted = data.name.toLocaleLowerCase('ru')
    const duplicate = sameType.find((category) => category.name.toLocaleLowerCase('ru') === wanted)
    if (duplicate) {
      return jsonError(409, `Категория «${duplicate.name}» с типом ${data.type} уже есть (id ${duplicate.id}).`)
    }

    const { lastInsertRowid } = db.prepare('INSERT INTO categories (name, type) VALUES (@name, @type)').run(data)
    const created = db.prepare('SELECT id, name, type FROM categories WHERE id = ?').get(lastInsertRowid)
    return Response.json(created, { status: 201 })
  } catch (error) {
    return serverError(error, 'создать категорию')
  }
}
