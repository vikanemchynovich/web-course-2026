/**
 * Подключение к SQLite: открывает файл базы, создаёт таблицы (если их ещё нет)
 * и при первом запуске добавляет стартовые категории.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const here = path.dirname(fileURLToPath(import.meta.url))

// Файл базы лежит рядом с server.js. Путь можно переопределить переменной окружения DB_PATH
const DB_PATH = process.env.DB_PATH ?? path.join(here, 'database.sqlite')

// DEBUG_SQL=1 npm start — печатать в консоль каждый SQL-запрос (видно, что фильтры попадают в WHERE)
export const db = new Database(DB_PATH, { verbose: process.env.DEBUG_SQL ? console.log : undefined })

// В SQLite проверка внешних ключей по умолчанию выключена — включаем,
// чтобы база сама не дала сохранить операцию с несуществующей категорией
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('income', 'expense'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount REAL NOT NULL,
    category_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    comment TEXT,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );
`)

const STARTER_CATEGORIES = [
  { name: 'Еда', type: 'expense' },
  { name: 'Транспорт', type: 'expense' },
  { name: 'Зарплата', type: 'income' },
]

/** Если категорий ещё нет (первый запуск), добавляем стартовые одной транзакцией */
function seedCategories() {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM categories').get()
  if (count > 0) return

  const insert = db.prepare('INSERT INTO categories (name, type) VALUES (@name, @type)')
  const insertAll = db.transaction((categories) => {
    for (const category of categories) insert.run(category)
  })
  insertAll(STARTER_CATEGORIES)
  console.log(`Добавлены стартовые категории: ${STARTER_CATEGORIES.map((c) => c.name).join(', ')}`)
}

seedCategories()

export { DB_PATH }
