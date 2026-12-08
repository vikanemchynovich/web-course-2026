'use client'

import { useState } from 'react'
import { buildTransactionsQuery } from '@/lib/api'
import { EMPTY_FILTERS } from '@/lib/settings'
import { validateFilters } from '@/lib/formValidation'
import { TYPE_GROUP_LABELS, groupByType, monthRange } from '@/lib/format'

/**
 * Фильтры. Каждое изменение отдаётся наверх (onApply) и становится новым запросом
 * GET /api/transactions?…; отбирает операции SQL-запрос в route handler, а не браузер.
 */
export default function Filters({ filters, categories, onApply }) {
  // Перевёрнутый диапазон дат не отправляем, но показываем в полях, пока пользователь его не исправит
  const [invalidDraft, setInvalidDraft] = useState(null)
  const values = invalidDraft ?? filters
  const error = invalidDraft ? validateFilters(invalidDraft) : ''

  function apply(next) {
    if (validateFilters(next)) {
      setInvalidDraft(next)
      return
    }
    setInvalidDraft(null)
    onApply(next)
  }

  function handleChange(event) {
    const { name, value } = event.target
    const next = { ...values, [name]: value }
    if (name === 'type' && next.categoryId) {
      // Сменился тип — выбранная категория другого типа из фильтра убирается
      const category = categories.find((item) => String(item.id) === next.categoryId)
      if (value && category?.type !== value) next.categoryId = ''
    }
    apply(next)
  }

  const groups = groupByType(categories)

  return (
    <section className="panel panel--filters" aria-labelledby="filters-title">
      <div className="panel__head">
        <h2 className="panel__title panel__title--small" id="filters-title">Фильтры</h2>
        <div className="quick-ranges">
          <button className="chip" type="button" onClick={() => apply({ ...values, ...monthRange(0) })}>Этот месяц</button>
          <button className="chip" type="button" onClick={() => apply({ ...values, ...monthRange(-1) })}>Прошлый месяц</button>
        </div>
      </div>

      <form className="filters" onSubmit={(event) => event.preventDefault()} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="filter-type">Тип</label>
          <select className="input select" id="filter-type" name="type" value={values.type} onChange={handleChange}>
            <option value="">Все типы</option>
            <option value="income">Доходы</option>
            <option value="expense">Расходы</option>
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="filter-category">Категория</label>
          <select className="input select" id="filter-category" name="categoryId" value={values.categoryId} onChange={handleChange}>
            <option value="">Все категории</option>
            {Object.entries(groups).map(([type, items]) =>
              items.length === 0 ? null : (
                <optgroup key={type} label={TYPE_GROUP_LABELS[type]}>
                  {items.map((category) => (
                    // При выбранном типе категории другого типа выключены: сервер всё равно вернул бы пусто
                    <option key={category.id} value={String(category.id)} disabled={Boolean(values.type) && values.type !== type}>
                      {category.name}
                    </option>
                  ))}
                </optgroup>
              ),
            )}
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="filter-from">С даты</label>
          <input className="input" id="filter-from" name="from" type="date" value={values.from} onChange={handleChange} aria-invalid={error ? true : undefined} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="filter-to">По дату</label>
          <input className="input" id="filter-to" name="to" type="date" value={values.to} onChange={handleChange} aria-invalid={error ? true : undefined} />
        </div>

        {error && <p className="form__error filters__error" role="alert">{error}</p>}

        <div className="filters__footer">
          <p className="request-line" title="Фильтрует сервер: эти параметры попадают в WHERE SQL-запроса">
            <span className="request-line__method">GET</span>
            <code className="request-line__url" data-testid="request-url">/api/transactions{buildTransactionsQuery(filters)}</code>
          </p>
          <button className="button button--small button--ghost" type="button" onClick={() => apply({ ...EMPTY_FILTERS })}>
            Сбросить
          </button>
        </div>
      </form>
    </section>
  )
}
