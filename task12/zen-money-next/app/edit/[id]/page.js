import Link from 'next/link'
import { Suspense } from 'react'
import EditTransactionView from '@/components/EditTransactionView'
import { Loading } from '@/components/LoadState'

export const metadata = { title: 'Редактирование операции' }

/**
 * Маршрут «/edit/[id]» — папка в квадратных скобках задаёт динамический сегмент:
 * /edit/5 → id = '5'. Значение читает клиентский компонент через useParams().
 * id известен только во время запроса, поэтому компонент обёрнут в Suspense:
 * Next.js заранее отрисует заглушку, а форму — уже в браузере.
 */
export default function EditPage() {
  return (
    <>
      <div className="page-head">
        <Link className="back-link" href="/">← К списку операций</Link>
        <h1 className="page-title">Редактирование</h1>
      </div>
      <div className="narrow">
        <Suspense fallback={<Loading text="Загружаем операцию…" />}>
          <EditTransactionView />
        </Suspense>
      </div>
    </>
  )
}
