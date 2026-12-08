'use client'

import { useRef, useState } from 'react'
import { createTransaction } from '@/lib/api'
import { formatSigned } from '@/lib/format'
import { useCategories } from '@/hooks/useCategories'
import { useToast } from './ToastProvider'
import TransactionForm from './TransactionForm'
import CategoryForm from './CategoryForm'
import { LoadError, Loading } from './LoadState'

/** Страница /add: форма операции и форма своей категории — у них общий список категорий */
export default function AddTransactionView() {
  const { categories, status, error, reload, addCategory } = useCategories()
  const { showToast } = useToast()
  const [categoryType, setCategoryType] = useState('expense')
  const [justCreated, setJustCreated] = useState(null)
  const categoryNameRef = useRef(null)
  const categoryPanelRef = useRef(null)

  if (status === 'loading') return <Loading text="Загружаем категории…" />
  if (status === 'error') return <LoadError title="Не удалось загрузить категории" error={error} onRetry={reload} />

  async function handleCreate(data) {
    const saved = await createTransaction(data) // ошибку покажет сама форма
    showToast(`${saved.category_name}, ${formatSigned(saved.amount, saved.type === 'income' ? 1 : -1)}`, {
      title: 'Операция добавлена',
      action: { href: '/', label: 'Открыть список →' },
    })
  }

  function handleNewCategory(type) {
    setCategoryType(type)
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    categoryPanelRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    categoryNameRef.current?.focus({ preventScroll: true })
  }

  function handleCategoryCreated(category) {
    addCategory(category)
    setJustCreated(category)
    showToast('Она уже выбрана в форме операции.', { title: `Категория «${category.name}» создана` })
  }

  return (
    <div className="add-layout">
      <section className="panel panel--form" aria-labelledby="add-form-title">
        <h2 className="panel__title" id="add-form-title">Новая операция</h2>
        <TransactionForm
          categories={categories}
          submitLabel="Добавить операцию"
          busyLabel="Добавляем…"
          onSubmit={handleCreate}
          resetAfterSubmit
          selectCategory={justCreated}
          onNewCategory={handleNewCategory}
        />
      </section>

      <section ref={categoryPanelRef} className="panel panel--category" aria-labelledby="category-form-title">
        <h2 className="panel__title panel__title--small" id="category-form-title">Своя категория</h2>
        <CategoryForm
          categories={categories}
          type={categoryType}
          onTypeChange={setCategoryType}
          onCreated={handleCategoryCreated}
          nameRef={categoryNameRef}
        />
      </section>
    </div>
  )
}
