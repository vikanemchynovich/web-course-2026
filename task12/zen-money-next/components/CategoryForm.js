'use client'

import { useState } from 'react'
import { createCategory, describeError } from '@/lib/api'
import { hasErrors, validateCategoryForm } from '@/lib/formValidation'
import TypeSwitch from './TypeSwitch'

/**
 * Своя категория → POST /api/categories.
 * type и onTypeChange приходят от родителя: кнопка «+ своя категория» в форме операции
 * подставляет сюда тип операции. nameRef — чтобы родитель мог поставить фокус в поле.
 */
export default function CategoryForm({ categories, type, onTypeChange, onCreated, nameRef }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState({ text: '', attempt: 0 })
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError((current) => ({ ...current, text: '' }))

    const { data, errors } = validateCategoryForm({ name, type }, categories)
    setError(errors.name ?? '')
    if (hasErrors(errors)) {
      nameRef.current?.focus()
      return
    }

    setBusy(true)
    try {
      const created = await createCategory(data)
      setName('')
      onCreated(created)
    } catch (requestError) {
      const { title, message } = describeError(requestError)
      setFormError((current) => ({ text: `${title}: ${message}`, attempt: current.attempt + 1 }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-label="Создать категорию">
      <div className="field">
        <label className="field__label" htmlFor="cat-name">Название</label>
        <input
          ref={nameRef}
          className="input"
          id="cat-name"
          name="name"
          type="text"
          maxLength={50}
          autoComplete="off"
          placeholder="Кафе"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby="cat-name-error"
        />
        <p className="field__error" id="cat-name-error">{error}</p>
      </div>

      <TypeSwitch name="category-type" value={type} onChange={onTypeChange} />

      {formError.text && (
        <p key={formError.attempt} className="form__error shake" role="alert" data-testid="category-form-error">
          {formError.text}
        </p>
      )}

      <button className="button button--secondary" type="submit" disabled={busy} aria-busy={busy}>
        {busy ? 'Создаём…' : 'Создать категорию'}
      </button>
    </form>
  )
}
