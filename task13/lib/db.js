/**
 * Одно подключение к SQLite на всё приложение. Этот файл импортируют все route handlers
 * в app/api/, но база открывается только один раз.
 *
 * Таблицы те же, что в лабораторной №10–11 (Express + SQLite), поэтому можно подключить
 * и тот же файл базы: DB_PATH=../task10-11/server/database.sqlite npm run dev
 *
 * Только для сервера: better-sqlite3 работает в Node.js, в браузер этот модуль не попадает,
 * потому что его импортируют только route handlers.
 */
import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'

/**
 * Где лежит файл базы:
 * - DB_PATH — свой путь (относительно папки проекта);
 * - на Vercel (там задана переменная VERCEL) — /tmp. Папка проекта на Vercel доступна только
 *   для чтения, писать можно лишь в /tmp. Но /tmp у каждого экземпляра функции свой
 *   и очищается, когда экземпляр останавливается: данные там временные (подробнее в README);
 * - иначе — data/database.sqlite в папке проекта.
 * Комментарий turbopackIgnore говорит сборщику не включать в сборку всё, на что «может» указывать путь.
 */
function resolveDbPath() {
  if (process.env.DB_PATH) return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DB_PATH)
  if (process.env.VERCEL) return '/tmp/zen-money.sqlite'
  return path.join(process.cwd(), 'data', 'database.sqlite')
}

export const DB_PATH = resolveDbPath()
const IS_TEMPORARY = DB_PATH.startsWith('/tmp/')

const SCHEMA = `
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
`

const STARTER_CATEGORIES = [
  { name: 'Еда', type: 'expense' },
  { name: 'Транспорт', type: 'expense' },
  { name: 'Зарплата', type: 'income' },
]

function openDatabase() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true }) // папку data/ SQLite сам не создаёт
  // DEBUG_SQL=1 npm run dev — печатать в терминал каждый SQL-запрос
  const db = new Database(DB_PATH, { verbose: process.env.DEBUG_SQL ? console.log : undefined })
  // Без этой настройки SQLite не проверяет внешние ключи
  db.pragma('foreign_keys = ON')
  // Таблиц ещё нет — значит, база только что создана (на Vercel: новый экземпляр функции)
  const isNewFile = db.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type = 'table'").get().count === 0
  db.exec(SCHEMA)

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM categories').get()
  if (count === 0) {
    const insert = db.prepare('INSERT INTO categories (name, type) VALUES (@name, @type)')
    db.transaction(() => STARTER_CATEGORIES.forEach((category) => insert.run(category)))()
    console.log(`Добавлены стартовые категории: ${STARTER_CATEGORIES.map((c) => c.name).join(', ')}`)
  }

  // Когда этот экземпляр сервера открыл базу и создал ли он файл заново.
  // На Vercel по этому времени видно, что экземпляр функции пересоздался и база начата с нуля
  globalThis.zenMoneyDbInfo = {
    temporary: IS_TEMPORARY,
    createdNow: isNewFile,
    openedAt: new Date().toISOString(),
  }
  console.log(`База данных: ${DB_PATH}${isNewFile ? ' (создана)' : ''}`)
  return db
}

/**
 * Подключение храним в globalThis. В режиме разработки Next.js перезагружает изменённые модули,
 * и обычная переменная модуля обнулялась бы: при каждой правке открывалось бы новое соединение.
 * globalThis переживает такие перезагрузки, поэтому соединение остаётся одним.
 *
 * База открывается лениво, при первом запросе: при `next build` файл базы не создаётся.
 */
export function getDb() {
  globalThis.zenMoneyDb ??= openDatabase()
  return globalThis.zenMoneyDb
}

/** Сведения о хранилище для GET /api: временное ли оно и когда база открыта */
export function getDbInfo() {
  getDb()
  return globalThis.zenMoneyDbInfo
}
