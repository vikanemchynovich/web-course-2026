/**
 * GET /api — список маршрутов (как GET / у Express-сервера) и сведения о хранилище:
 * storage.temporary = true на Vercel (база в /tmp), storage.openedAt — когда этот экземпляр
 * сервера открыл базу. Если время сменилось, а данные пропали — экземпляр пересоздан.
 */
import { connection } from 'next/server'
import { getDbInfo } from '@/lib/db'
import { serverError } from '@/lib/http'

export async function GET() {
  await connection() // ответ зависит от состояния сервера — не готовить его при сборке
  try {
    return Response.json({
      name: 'Zen-Money API (Next.js Route Handlers)',
      routes: ['/api/categories', '/api/transactions', '/api/transactions/:id'],
      storage: getDbInfo(),
    })
  } catch (error) {
    return serverError(error, 'получить сведения об API')
  }
}
