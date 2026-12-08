import Link from 'next/link'
import AddTransactionView from '@/components/AddTransactionView'

export const metadata = { title: 'Новая операция' }

/** Маршрут «/add» — форма добавления операции (и своей категории) */
export default function AddPage() {
  return (
    <>
      <div className="page-head">
        <Link className="back-link" href="/">← К списку операций</Link>
        <h1 className="page-title">Добавить операцию</h1>
      </div>
      <AddTransactionView />
    </>
  )
}
