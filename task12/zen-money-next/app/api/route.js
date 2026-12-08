/** GET /api — подсказка, какие маршруты есть (как GET / у Express-сервера) */
export function GET() {
  return Response.json({ name: 'Zen-Money API (Next.js Route Handlers)', routes: ['/api/categories', '/api/transactions', '/api/transactions/:id'] })
}
