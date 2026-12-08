/**
 * Роуты категорий:
 *   GET  /categories — все категории
 *   POST /categories — создать категорию { name, type }
 */
import { Router } from 'express'
import { db } from '../db.js'
import { validateCategory } from '../validation.js'
import { sendError, sendServerError } from '../http.js'

export const categoriesRouter = Router()

categoriesRouter.get('/', (req, res) => {
  try {
    const categories = db.prepare('SELECT id, name, type FROM categories ORDER BY type, name').all()
    res.json(categories)
  } catch (error) {
    sendServerError(res, error, 'получить категории')
  }
})

categoriesRouter.post('/', (req, res) => {
  try {
    const { data, error } = validateCategory(req.body)
    if (error) return sendError(res, 400, error)

    // Две одинаковые категории («Еда» расход дважды) не нужны: отвечаем 409 Conflict.
    // Регистр сравниваем в JavaScript: lower() в SQLite понимает только латиницу, «Кафе» и «кафе» для него разные
    const sameType = db.prepare('SELECT id, name FROM categories WHERE type = ?').all(data.type)
    const wanted = data.name.toLocaleLowerCase('ru')
    const duplicate = sameType.find((category) => category.name.toLocaleLowerCase('ru') === wanted)
    if (duplicate) {
      return sendError(res, 409, `Категория «${duplicate.name}» с типом ${data.type} уже есть (id ${duplicate.id}).`)
    }

    const { lastInsertRowid } = db.prepare('INSERT INTO categories (name, type) VALUES (@name, @type)').run(data)
    const created = db.prepare('SELECT id, name, type FROM categories WHERE id = ?').get(lastInsertRowid)
    res.status(201).json(created)
  } catch (error) {
    sendServerError(res, error, 'создать категорию')
  }
})
