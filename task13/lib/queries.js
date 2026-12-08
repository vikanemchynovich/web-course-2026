/**
 * SQL-запросы, общие для нескольких route handlers.
 */
import { getDb } from './db.js'

// К операции сразу присоединяем название и тип категории. Тип (доход/расход) хранится
// у категории, поэтому фильтр ?type= тоже работает через JOIN.
export const SELECT_TRANSACTIONS = `
  SELECT t.id, t.amount, t.category_id, t.date, t.comment,
         c.name AS category_name, c.type AS type
  FROM transactions AS t
  JOIN categories AS c ON c.id = t.category_id`

export function findTransaction(id) {
  return getDb().prepare(`${SELECT_TRANSACTIONS} WHERE t.id = ?`).get(id)
}

export function categoryExists(id) {
  return Boolean(getDb().prepare('SELECT 1 FROM categories WHERE id = ?').get(id))
}
