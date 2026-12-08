/**
 * Zen-Money API — точка входа.
 * Запуск: npm start (или node server.js) → http://localhost:3001
 */
import express from 'express'
import cors from 'cors'
import { db, DB_PATH } from './db.js'
import { categoriesRouter } from './routes/categories.js'
import { transactionsRouter } from './routes/transactions.js'
import { sendError } from './http.js'

const PORT = Number(process.env.PORT) || 3001

const app = express()

// Глобальные middleware: разрешаем запросы с других адресов (фронтенд на другом порту)
// и разбираем JSON из тела запроса в req.body
app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ name: 'Zen-Money API', routes: ['/categories', '/transactions'] })
})

app.use('/categories', categoriesRouter)
app.use('/transactions', transactionsRouter)

// Неизвестный адрес — 404 в том же формате { error }
app.use((req, res) => {
  sendError(res, 404, `Маршрут не найден: ${req.method} ${req.originalUrl}`)
})

// Обработчик ошибок, которые случились до роутов (например, express.json не смог разобрать тело).
// У него четыре параметра — так Express понимает, что это обработчик ошибок
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Тело запроса — некорректный JSON.')
  }
  if (error.type === 'entity.too.large') {
    return sendError(res, 413, 'Слишком большое тело запроса.')
  }
  console.error('Необработанная ошибка:', error)
  sendError(res, 500, 'Внутренняя ошибка сервера.')
})

const server = app.listen(PORT, () => {
  console.log(`Zen-Money API: http://localhost:${PORT}`)
  console.log(`База данных: ${DB_PATH}`)
})

// Ctrl+C — аккуратно закрываем сервер и файл базы
function shutdown() {
  server.close(() => {
    db.close()
    process.exit(0)
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
