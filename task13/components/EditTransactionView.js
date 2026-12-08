'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { describeError, getTransaction, updateTransaction } from '@/lib/api'
import { useCategories } from '@/hooks/useCategories'
import { useToast } from './ToastProvider'
import TransactionForm from './TransactionForm'
import { LoadError, Loading } from './LoadState'

/** Страница /edit/[id]: загружает операцию, показывает её в форме, сохраняет через PUT */
export default function EditTransactionView() {
  const { id } = useParams() // значение сегмента [id] из адреса
  const router = useRouter()
  const { showToast } = useToast()
  const { categories, status: categoriesStatus, error: categoriesError, reload: reloadCategories } = useCategories()
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState({ key: null, transaction: null, error: null })
  const key = `${id}#${attempt}`

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const transaction = await getTransaction(id, controller.signal)
        setLoaded({ key, transaction, error: null })
      } catch (error) {
        if (error.name === 'AbortError') return
        setLoaded({ key, transaction: null, error: describeError(error) })
      }
    }
    load()
    return () => controller.abort()
  }, [id, key])

  if (categoriesStatus === 'error') {
    return <LoadError title="Не удалось загрузить категории" error={categoriesError} onRetry={reloadCategories} />
  }
  if (loaded.key !== key || categoriesStatus === 'loading') return <Loading text="Загружаем операцию…" />
  if (loaded.error) {
    return (
      <LoadError title="Операцию не удалось открыть" error={loaded.error} onRetry={() => setAttempt((value) => value + 1)}>
        <Link className="button button--small button--ghost" href="/">← К списку операций</Link>
      </LoadError>
    )
  }

  async function handleSave(data) {
    const saved = await updateTransaction(id, data) // 400/404 покажет форма
    showToast(`${saved.category_name}, ${saved.date}`, { title: 'Изменения сохранены' })
    router.push('/') // переход на главную без перезагрузки страницы
  }

  return (
    <section className="panel panel--form is-editing" aria-labelledby="edit-form-title">
      <h2 className="panel__title" id="edit-form-title">Операция №{loaded.transaction.id}</h2>
      <TransactionForm
        key={loaded.transaction.id}
        categories={categories}
        transaction={loaded.transaction}
        submitLabel="Сохранить изменения"
        busyLabel="Сохраняем…"
        onSubmit={handleSave}
        cancelHref="/"
      />
    </section>
  )
}
