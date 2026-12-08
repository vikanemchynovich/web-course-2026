'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { deleteTransaction, describeError, getTransactions } from '@/lib/api'
import { updateSettings, useSettings } from '@/lib/settings'
import { useCategories } from '@/hooks/useCategories'
import { useToast } from './ToastProvider'
import Summary from './Summary'
import Filters from './Filters'
import TransactionCard from './TransactionCard'

const isFiltered = (filters) => Boolean(filters.type || filters.categoryId || filters.from || filters.to)

/** Сводка считается на клиенте по загруженному списку — в копейках, чтобы не было 0.30000000000000004 */
function calculateSummary(transactions) {
  let incomeCents = 0
  let expenseCents = 0
  for (const { type, amount } of transactions) {
    const cents = Math.round(amount * 100)
    if (type === 'income') incomeCents += cents
    else expenseCents += cents
  }
  return {
    income: incomeCents / 100,
    expense: expenseCents / 100,
    balance: (incomeCents - expenseCents) / 100,
    count: transactions.length,
  }
}

/**
 * Главная страница: сводка, фильтры, список операций.
 * Клиентский компонент: хранит состояние (useState), загружает данные (useEffect),
 * реагирует на нажатия. Всё это работает только в браузере, поэтому вверху 'use client'.
 */
export default function TransactionsDashboard() {
  const { filters } = useSettings() // последний фильтр из localStorage
  const { categories, status: categoriesStatus } = useCategories()
  const { showToast } = useToast()

  const [reloadKey, setReloadKey] = useState(0)
  const [list, setList] = useState({ key: null, status: 'loading', items: [], error: null })
  const [pendingDeleteId, setPendingDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Ключ запроса: пока пришедший ответ относится к другому ключу, показываем «Загружаем…»
  const requestKey = `${JSON.stringify(filters)}#${reloadKey}`
  const loading = list.key !== requestKey

  // Новый фильтр → новый GET /api/transactions?… Предыдущий запрос отменяется,
  // чтобы медленный старый ответ не показал операции не по тому фильтру
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const items = await getTransactions(filters, controller.signal)
        setList({ key: requestKey, status: 'ready', items, error: null })
      } catch (error) {
        if (error.name === 'AbortError') return
        setList({ key: requestKey, status: 'error', items: [], error: describeError(error) })
      }
    }
    load()
    return () => controller.abort()
  }, [filters, requestKey])

  // Сохранённой в фильтре категории больше нет — убираем её из фильтра
  useEffect(() => {
    if (categoriesStatus !== 'ready' || !filters.categoryId) return
    if (!categories.some((category) => String(category.id) === filters.categoryId)) {
      updateSettings({ filters: { ...filters, categoryId: '' } })
    }
  }, [categories, categoriesStatus, filters])

  const totals = useMemo(() => calculateSummary(list.items), [list.items])
  const filtered = isFiltered(filters)
  const reload = () => setReloadKey((value) => value + 1)

  async function confirmDelete(id) {
    setDeletingId(id)
    try {
      await deleteTransaction(id)
      showToast('Операция удалена.', { title: 'Готово' })
      reload()
    } catch (error) {
      const { title, message } = describeError(error)
      showToast(message, { kind: 'error', title })
      if (error.status === 404) reload() // уже удалили в другой вкладке — обновим список
    } finally {
      setDeletingId(null)
      setPendingDeleteId(null)
    }
  }

  return (
    <div className="dashboard">
      <Summary totals={totals} filtered={filtered} unavailable={list.status === 'error'} />

      <div className="dashboard__body">
        <Filters filters={filters} categories={categories} onApply={(next) => updateSettings({ filters: next })} />

        <section className="panel panel--list" aria-labelledby="list-title">
          <div className="panel__head">
            <h2 className="panel__title panel__title--small" id="list-title">Список</h2>
            <span className="counter" data-testid="list-counter">{list.items.length}</span>
          </div>

          <div className="list-state" role="status" data-kind={loading ? 'loading' : list.status === 'error' ? 'error' : list.items.length === 0 ? 'empty' : 'none'}>
            {loading ? (
              <p className="list-state__loading"><span className="spinner" aria-hidden="true" />Загружаем операции…</p>
            ) : list.status === 'error' ? (
              <>
                <p className="list-state__title">Не удалось загрузить операции</p>
                <p className="list-state__text">{list.error.title}. {list.error.message}</p>
                <button className="button button--small button--primary" type="button" onClick={reload}>Повторить</button>
              </>
            ) : list.items.length === 0 ? (
              filtered ? (
                <>
                  <p className="list-state__title">Под фильтр ничего не попало</p>
                  <p className="list-state__text">Измените условия или сбросьте фильтры.</p>
                </>
              ) : (
                <>
                  <p className="list-state__title">Операций пока нет</p>
                  <Link className="button button--small button--primary" href="/add">Добавить первую операцию</Link>
                </>
              )
            ) : null}
          </div>

          <ul className={`tx-list${loading && list.items.length > 0 ? ' is-stale' : ''}`} aria-busy={loading}>
            {list.items.map((transaction) => (
              <TransactionCard
                key={transaction.id}
                transaction={transaction}
                confirming={pendingDeleteId === transaction.id}
                deleting={deletingId === transaction.id}
                onDelete={() => setPendingDeleteId(transaction.id)}
                onCancel={() => setPendingDeleteId(null)}
                onConfirm={() => confirmDelete(transaction.id)}
              />
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
