'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { describeError } from '@/lib/api'
import { hasErrors, validateTransactionForm } from '@/lib/formValidation'
import { amountToInput, groupByType, todayISO } from '@/lib/format'
import TypeSwitch from './TypeSwitch'

function initialValues(transaction) {
  if (!transaction) return { type: 'expense', amount: '', categoryId: '', date: todayISO(), comment: '' }
  return {
    type: transaction.type,
    amount: amountToInput(transaction.amount),
    categoryId: String(transaction.category_id),
    date: transaction.date,
    comment: transaction.comment ?? '',
  }
}

/**
 * Форма операции — общая для /add (добавление) и /edit/[id] (редактирование).
 *
 * onSubmit(data) — родитель отправляет запрос; если он бросит ошибку (400/404/500…),
 * форма покажет её текст. resetAfterSubmit — очистить сумму и комментарий после успеха
 * (тип, категория и дата остаются: удобно вводить несколько операций подряд).
 * selectCategory — только что созданная категория: форма сразу её выбирает.
 */
export default function TransactionForm({
  categories,
  transaction = null,
  submitLabel,
  busyLabel,
  onSubmit,
  resetAfterSubmit = false,
  cancelHref = null,
  selectCategory = null,
  onNewCategory = null,
}) {
  const [values, setValues] = useState(() => initialValues(transaction))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState({ text: '', attempt: 0 })
  const [busy, setBusy] = useState(false)
  const amountRef = useRef(null)
  const categoryRef = useRef(null)
  const dateRef = useRef(null)
  const commentRef = useRef(null)

  // Создали новую категорию на этой же странице — выбираем её в форме.
  // Так React советует подстраивать состояние под новый проп: прямо при отрисовке, без useEffect
  const [selectedFor, setSelectedFor] = useState(selectCategory)
  if (selectCategory !== selectedFor) {
    setSelectedFor(selectCategory)
    if (selectCategory) {
      setValues((current) => ({ ...current, type: selectCategory.type, categoryId: String(selectCategory.id) }))
      setErrors(({ category, ...rest }) => rest)
    }
  }

  const options = groupByType(categories)[values.type] ?? []

  function setField(name, value, errorKey = name) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[errorKey]) return current
      const { [errorKey]: removed, ...rest } = current
      return rest
    })
  }

  function changeType(type) {
    setValues((current) => {
      // Категория другого типа к новому типу не подходит — сбрасываем выбор
      const keep = (groupByType(categories)[type] ?? []).some((category) => String(category.id) === current.categoryId)
      return { ...current, type, categoryId: keep ? current.categoryId : '' }
    })
    setErrors(({ category, ...rest }) => rest)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError((current) => ({ ...current, text: '' }))

    // 1. Клиентская проверка — чтобы не ждать сервер из-за пустого поля
    const { data, errors: found } = validateTransactionForm(values, categories)
    setErrors(found)
    if (hasErrors(found)) {
      // Фокус на первое поле с ошибкой
      const refs = { amount: amountRef, category: categoryRef, date: dateRef, comment: commentRef }
      const first = ['amount', 'category', 'date', 'comment'].find((name) => found[name])
      refs[first].current?.focus()
      return
    }

    // 2. Запрос делает родитель; сервер проверит всё ещё раз
    setBusy(true)
    try {
      await onSubmit(data)
      if (resetAfterSubmit) {
        setValues((current) => ({ ...current, amount: '', comment: '' }))
        amountRef.current?.focus()
      }
    } catch (error) {
      const { title, message } = describeError(error)
      setFormError((current) => ({ text: `${title}: ${message}`, attempt: current.attempt + 1 }))
    } finally {
      setBusy(false)
    }
  }

  const invalid = (name) => (errors[name] ? true : undefined)

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-label={submitLabel}>
      <TypeSwitch name="type" value={values.type} onChange={changeType} />

      <div className="field">
        <label className="field__label" htmlFor="tx-amount">Сумма, ₽</label>
        <input
          ref={amountRef}
          className="input input--amount"
          id="tx-amount"
          name="amount"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="1500,50"
          value={values.amount}
          onChange={(event) => setField('amount', event.target.value)}
          aria-invalid={invalid('amount')}
          aria-describedby="tx-amount-error"
        />
        <p className="field__error" id="tx-amount-error">{errors.amount}</p>
      </div>

      <div className="field">
        <div className="field__head">
          <label className="field__label" htmlFor="tx-category">Категория</label>
          {onNewCategory && (
            <button className="link-button" type="button" onClick={() => onNewCategory(values.type)}>
              + своя категория
            </button>
          )}
        </div>
        <select
          ref={categoryRef}
          className="input select"
          id="tx-category"
          name="category_id"
          value={values.categoryId}
          onChange={(event) => setField('categoryId', event.target.value, 'category')}
          aria-invalid={invalid('category')}
          aria-describedby="tx-category-error"
        >
          <option value="">{options.length ? 'Выберите категорию' : 'Нет категорий этого типа'}</option>
          {options.map((category) => (
            <option key={category.id} value={String(category.id)}>{category.name}</option>
          ))}
        </select>
        <p className="field__error" id="tx-category-error">{errors.category}</p>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="tx-date">Дата</label>
        <input
          ref={dateRef}
          className="input"
          id="tx-date"
          name="date"
          type="date"
          value={values.date}
          onChange={(event) => setField('date', event.target.value)}
          aria-invalid={invalid('date')}
          aria-describedby="tx-date-error"
        />
        <p className="field__error" id="tx-date-error">{errors.date}</p>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="tx-comment">
          Комментарий <span className="field__hint">— необязательно</span>
        </label>
        <input
          ref={commentRef}
          className="input"
          id="tx-comment"
          name="comment"
          type="text"
          maxLength={500}
          autoComplete="off"
          placeholder="Продукты на неделю"
          value={values.comment}
          onChange={(event) => setField('comment', event.target.value)}
          aria-invalid={invalid('comment')}
          aria-describedby="tx-comment-error"
        />
        <p className="field__error" id="tx-comment-error">{errors.comment}</p>
      </div>

      {/* key меняется при каждой ошибке — анимация «встряски» запускается заново */}
      {formError.text && (
        <p key={formError.attempt} className="form__error shake" role="alert" data-testid="form-error">
          {formError.text}
        </p>
      )}

      <div className="form__actions">
        <button className="button button--primary" type="submit" disabled={busy} aria-busy={busy}>
          {busy ? busyLabel : submitLabel}
        </button>
        {cancelHref && (
          <Link className="button button--ghost" href={cancelHref}>Отмена</Link>
        )}
      </div>
    </form>
  )
}
