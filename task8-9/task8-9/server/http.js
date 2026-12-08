/**
 * Общие ответы с ошибками: тело всегда { "error": "..." }.
 */

/** Ответ с ошибкой и понятным текстом: 400, 404, 409… */
export function sendError(res, status, message) {
  return res.status(status).json({ error: message })
}

/**
 * Непредвиденная ошибка внутри роута (например, сбой базы): пишем подробности в консоль сервера,
 * а клиенту отвечаем 500 без внутренних деталей — сервер при этом продолжает работать.
 */
export function sendServerError(res, error, action) {
  console.error(`Ошибка: ${action}:`, error)
  return sendError(res, 500, `Внутренняя ошибка сервера: не удалось ${action}.`)
}
