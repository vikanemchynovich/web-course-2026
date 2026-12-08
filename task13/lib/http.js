/**
 * Общие ответы для route handlers — тот же формат, что у Express-сервера из лабораторной №10–11:
 * успех — JSON с данными, ошибка — { "error": "текст" } с нужным статусом.
 */

/** Ответ с ошибкой: 400, 404, 409… */
export function jsonError(status, message) {
  return Response.json({ error: message }, { status })
}

/**
 * Непредвиденная ошибка (например, сбой базы): подробности в терминал,
 * клиенту — 500 без внутренних деталей.
 */
export function serverError(error, action) {
  console.error(`Ошибка: ${action}:`, error)
  return jsonError(500, `Внутренняя ошибка сервера: не удалось ${action}.`)
}

/**
 * Тело запроса как JSON. В Express это делал express.json(), здесь — request.json().
 * Возвращает { body } или { response } с готовым ответом 400, если JSON битый.
 */
export async function readJson(request) {
  try {
    return { body: await request.json() }
  } catch {
    return { response: jsonError(400, 'Тело запроса — некорректный JSON.') }
  }
}
