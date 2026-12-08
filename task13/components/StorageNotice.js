'use client'

import { useEffect, useState } from 'react'
import { getApiInfo } from '@/lib/api'

const timeFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

/**
 * Плашка внизу страницы, только если база временная (деплой на Vercel, файл в /tmp).
 * Объясняет, почему данные могут исчезнуть, и показывает, когда текущий экземпляр открыл базу.
 * Локально (npm run dev) плашки нет: там база — обычный файл data/database.sqlite.
 */
export default function StorageNotice() {
  const [storage, setStorage] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const info = await getApiInfo(controller.signal)
        setStorage(info.storage)
      } catch {
        // Плашка необязательная: если запрос не удался, просто не показываем её
      }
    }
    load()
    return () => controller.abort()
  }, [])

  if (!storage?.temporary) return null

  return (
    <aside className="storage-notice" aria-label="О хранении данных">
      <strong className="storage-notice__title">Демо на Vercel: данные временные</strong>
      <p>
        SQLite-файл лежит во временной папке <code>/tmp</code> экземпляра серверной функции. Когда Vercel
        останавливает экземпляр или запускает новый, база начинается заново — только со стартовыми категориями.
      </p>
      <p className="storage-notice__meta">
        Текущая база открыта: {timeFormat.format(new Date(storage.openedAt))}
      </p>
    </aside>
  )
}
