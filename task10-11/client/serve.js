/**
 * Маленький статический сервер для клиента — без зависимостей, только Node.js.
 * Запуск: npm start (или node serve.js) → http://localhost:5173
 *
 * Зачем он нужен: страница подключает ES-модули (<script type="module">), а браузер
 * не загружает модули с адреса file:// — двойной клик по index.html даст ошибку CORS.
 * Подойдёт и любой другой статический сервер, например расширение Live Server в VS Code.
 */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 5173

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(body)
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed')

  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  } catch {
    return send(res, 400, 'Bad Request')
  }
  if (pathname.endsWith('/')) pathname += 'index.html'

  // Не выпускаем за пределы папки клиента: /../server/database.sqlite → 403
  const filePath = path.resolve(ROOT, `.${pathname}`)
  if (!filePath.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden')

  try {
    const body = await readFile(filePath)
    const type = CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream'
    send(res, 200, req.method === 'HEAD' ? undefined : body, type)
  } catch {
    send(res, 404, 'Not Found')
  }
})

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Порт ${PORT} занят. Запустите на другом: PORT=5174 npm start (PowerShell: $env:PORT=5174; npm start)`)
    process.exit(1)
  }
  throw error
})

server.listen(PORT, () => {
  console.log(`Zen-Money (клиент): http://localhost:${PORT}`)
  console.log('Сервер API должен быть запущен отдельно: cd ../server && npm start')
})
