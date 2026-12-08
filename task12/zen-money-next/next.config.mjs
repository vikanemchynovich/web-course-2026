/** @type {import('next').NextConfig} */
const nextConfig = {
  // Настройки из create-next-app: Cache Components и Partial Prefetching.
  // Из-за cacheComponents route handlers с запросами к базе вызывают await connection(),
  // а страница /edit/[id] оборачивает компонент с useParams() в <Suspense>
  cacheComponents: true,
  partialPrefetching: true,
  // Не добавлять в AGENTS.md правила для ИИ-ассистентов (сам файл всё равно может появиться — он в .gitignore)
  agentRules: false,
}

export default nextConfig
