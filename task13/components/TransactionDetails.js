'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { deleteTransaction, describeError, getTransaction, getTransactions } from '@/lib/api'
import { TYPE_LABELS, formatDate, formatSigned } from '@/lib/format'
import { useToast } from './ToastProvider'
import { LoadError, Loading } from './LoadState'

const weekdayFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'long' })
const RELATED_LIMIT = 5

function weekday(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return weekdayFormat.format(new Date(year, month - 1, day))
}

const signOf = (transaction) => (transaction.type === 'income' ? 1 : -1)

/**
 * Подробный просмотр операции: GET /api/transactions/:id.
 * Ниже — другие операции той же категории: GET /api/transactions?category_id=…
 * (отбирает сервер, SQL-запросом).
 */
export default function TransactionDetails({ id }) {
  const router = useRouter()
  const { showToast } = useToast()
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState({ key: null, transaction: null, related: [], error: null })
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const cancelRef = useRef(null)
  const key = `${id}#${attempt}`

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const transaction = await getTransaction(id, controller.signal)
        const sameCategory = await getTransactions({ categoryId: String(transaction.category_id) }, controller.signal)
        setLoaded({ key, transaction, related: sameCategory, error: null })
      } catch (error) {
        if (error.name === 'AbortError') return
        setLoaded({ key, transaction: null, related: [], error: describeError(error) })
      }
    }
    load()
    return () => controller.abort()
  }, [id, key])

  // Вопрос «Удалить?» появился — фокус на «Нет», чтобы случайный Enter ничего не удалил
  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
  }, [confirming])

  if (loaded.key !== key) return <Loading text="Загружаем операцию…" />
  if (loaded.error) {
    return (
      <LoadError title="Операцию не удалось открыть" error={loaded.error} onRetry={() => setAttempt((value) => value + 1)}>
        <Link className="button button--small button--ghost" href="/">← К списку операций</Link>
      </LoadError>
    )
  }

  const { transaction, related } = loaded
  const { type, amount, date, comment, category_name: categoryName } = transaction

  // Другие операции категории: пропускаем открытую и берём не больше пяти
  const others = []
  for (const item of related) {
    if (item.id !== transaction.id && others.length < RELATED_LIMIT) others.push(item)
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteTransaction(transaction.id)
      showToast(`${categoryName}, ${formatSigned(amount, signOf(transaction))}`, { title: 'Операция удалена' })
      router.push('/')
    } catch (error) {
      const { title, message } = describeError(error)
      showToast(message, { kind: 'error', title })
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <div className="details-stack">
      <article className={`panel details details--${type}`} aria-labelledby="details-title">
        <div className="details__head">
          <span className="tx__badge details__badge">{TYPE_LABELS[type]}</span>
          <span className="details__id">№{transaction.id}</span>
        </div>

        <p className="details__amount" data-testid="details-amount">{formatSigned(amount, signOf(transaction))}</p>
        <h2 className="details__category" id="details-title">{categoryName}</h2>

        <dl className="details__list">
          <div className="details__row">
            <dt>Дата</dt>
            <dd>
              <time dateTime={date}>{formatDate(date)}</time>, {weekday(date)}
            </dd>
          </div>
          <div className="details__row">
            <dt>Тип</dt>
            <dd>{type === 'income' ? 'Доход — деньги пришли' : 'Расход — деньги ушли'}</dd>
          </div>
          <div className="details__row">
            <dt>Комментарий</dt>
            <dd className={comment ? 'details__comment' : 'details__empty'}>{comment || 'без комментария'}</dd>
          </div>
        </dl>

        {confirming ? (
          <div className="details__actions tx__actions--confirm" onKeyDown={(event) => event.key === 'Escape' && setConfirming(false)}>
            <span className="tx__confirm-text">Удалить эту операцию?</span>
            <button className="button button--small button--danger" type="button" disabled={deleting} onClick={handleDelete} data-action="confirm-delete">
              {deleting ? 'Удаляем…' : 'Да, удалить'}
            </button>
            <button ref={cancelRef} className="button button--small button--ghost" type="button" disabled={deleting} onClick={() => setConfirming(false)}>
              Нет
            </button>
          </div>
        ) : (
          <div className="details__actions">
            <Link className="button button--small button--primary" href={`/edit/${transaction.id}`}>✎ Изменить</Link>
            <button className="button button--small button--ghost" type="button" onClick={() => setConfirming(true)} data-action="delete">
              ✕ Удалить
            </button>
          </div>
        )}
      </article>

      <section className="panel related" aria-labelledby="related-title">
        <h2 className="panel__title panel__title--small" id="related-title">Ещё в категории «{categoryName}»</h2>
        {others.length === 0 ? (
          <p className="related__empty">Других операций в этой категории пока нет.</p>
        ) : (
          <ul className="related__list">
            {others.map((item) => (
              <li key={item.id}>
                {/* Переход между операциями — тот же динамический маршрут с другим id */}
                <Link className={`related__link related__link--${item.type}`} href={`/transaction/${item.id}`}>
                  <span className="related__date">{formatDate(item.date)}</span>
                  <span className="related__comment">{item.comment || 'без комментария'}</span>
                  <span className="related__amount">{formatSigned(item.amount, signOf(item))}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
