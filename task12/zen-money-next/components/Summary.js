import { formatMoney, formatSigned, plural } from '@/lib/format'

/** Сводка «Доходы / Расходы / Баланс». Числа считает родитель по загруженному списку */
export default function Summary({ totals, filtered, unavailable }) {
  const { income, expense, balance, count } = totals
  const operations = `${count} ${plural(count, 'операции', 'операциям', 'операциям')}`
  const note = unavailable
    ? 'Нет данных: список не загрузился'
    : filtered
      ? `Итого по ${operations} под фильтром`
      : `Итого по ${operations}`

  return (
    <section className="summary" aria-labelledby="summary-title">
      <h2 className="visually-hidden" id="summary-title">Итоги</h2>
      <div className="summary__tile summary__tile--income">
        <span className="summary__label">Доходы</span>
        <strong className="summary__value" data-testid="summary-income">{formatMoney(income)}</strong>
      </div>
      <div className="summary__tile summary__tile--expense">
        <span className="summary__label">Расходы</span>
        <strong className="summary__value" data-testid="summary-expense">{formatMoney(expense)}</strong>
      </div>
      <div className="summary__tile summary__tile--balance" data-sign={balance < 0 ? 'negative' : 'positive'}>
        <span className="summary__label">Баланс</span>
        <strong className="summary__value" data-testid="summary-balance">{formatSigned(balance, Math.sign(balance))}</strong>
      </div>
      <p className="summary__note">{note}</p>
    </section>
  )
}
