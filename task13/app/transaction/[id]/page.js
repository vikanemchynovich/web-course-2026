import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import TransactionDetails from '@/components/TransactionDetails'
import { Loading } from '@/components/LoadState'

export const metadata = { title: 'Операция' }

/**
 * Маршрут «/transaction/[id]» — подробный просмотр операции.
 * Папка [id] — динамический сегмент: /transaction/5 → params.id = '5'.
 *
 * params — Promise. id известен только во время запроса, поэтому его ждёт вложенный
 * компонент внутри <Suspense>: Next.js заранее отдаёт каркас страницы с заглушкой,
 * а детали подставляет, когда id известен.
 */
export default function TransactionPage({ params }) {
  return (
    <>
      <div className="page-head">
        <Link className="back-link" href="/">← К списку операций</Link>
        <h1 className="page-title">Операция</h1>
      </div>
      <div className="narrow">
        <Suspense fallback={<Loading text="Загружаем операцию…" />}>
          <TransactionById params={params} />
        </Suspense>
      </div>
    </>
  )
}

async function TransactionById({ params }) {
  const { id } = await params
  // /transaction/abc — такой страницы нет: сразу 404 (app/not-found.js)
  if (!/^\d+$/.test(id) || Number(id) <= 0) notFound()
  // Данные загружает клиентский компонент: GET /api/transactions/:id
  return <TransactionDetails id={id} />
}
