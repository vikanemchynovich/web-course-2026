import TransactionsDashboard from '@/components/TransactionsDashboard'

// title.template из layout.js действует только на вложенные страницы (/add, /edit/…),
// а эта страница лежит в том же сегменте, что и layout, — поэтому полный заголовок задаём сами
export const metadata = { title: { absolute: 'Операции · Zen-Money' } }

/**
 * Маршрут «/» — список операций и сводка.
 * Сама страница — серверный компонент (может экспортировать metadata), а всё интерактивное
 * внутри TransactionsDashboard — клиентский компонент с 'use client'.
 */
export default function HomePage() {
  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Операции</h1>
        <p className="page-subtitle">Доходы, расходы и баланс. Данные хранятся в SQLite и приходят из своего API.</p>
      </div>
      <TransactionsDashboard />
    </>
  )
}
