/**
 * Любой другой адрес внутри /api — 404 в том же JSON-формате { error },
 * как app.use((req, res) => …) в конце Express-сервера.
 * Без этого файла Next.js ответил бы HTML-страницей 404.
 */
import { jsonError } from '@/lib/http'

function notFound(request) {
  return jsonError(404, `Маршрут не найден: ${request.method} ${request.nextUrl.pathname}`)
}

export { notFound as GET, notFound as POST, notFound as PUT, notFound as PATCH, notFound as DELETE }
