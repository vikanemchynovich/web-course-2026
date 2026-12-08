/**
 * formValidation.js — клиентская проверка форм (в браузере).
 * Она нужна для удобства: явно пустое поле подсвечивается сразу, без запроса к серверу.
 * Защитой она не является — сервер проверяет всё заново в route handlers (lib/validation.js).
 *
 * Функции возвращают { data, errors }: data — значения, готовые к отправке;
 * errors — объект «имя поля → текст ошибки» (пустой, если всё в порядке).
 */

export const MAX_AMOUNT = 1_000_000_000
export const MAX_COMMENT_LENGTH = 500
export const MAX_NAME_LENGTH = 50

/** Дата строго YYYY-MM-DD и реально существующая — то же правило, что на сервере */
export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/**
 * Сумма из текстового поля. Принимает привычную запись: «1500», «1 500,50», «1500.5».
 * Возвращает { value } или { error }.
 */
export function parseAmount(text) {
  const normalized = String(text ?? '').replace(/[\s ]/g, '').replace(',', '.')
  if (normalized === '') return { error: 'Введите сумму.' }
  if (!/^\d+(\.\d+)?$/.test(normalized)) return { error: 'Сумма — это число, например 1500 или 1500,50.' }
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return { error: 'Не больше двух знаков после запятой (копейки).' }

  const value = Number(normalized)
  if (value <= 0) return { error: 'Сумма должна быть больше нуля.' }
  if (value > MAX_AMOUNT) return { error: 'Слишком большая сумма: максимум 1 000 000 000.' }
  return { value }
}

/** Форма операции. categories — загруженный список, чтобы проверить, что категория подходит по типу */
export function validateTransactionForm(values, categories) {
  const errors = {}

  const amount = parseAmount(values.amount)
  if (amount.error) errors.amount = amount.error

  const categoryId = Number(values.categoryId)
  const category = categories.find((item) => item.id === categoryId)
  if (!values.categoryId) {
    errors.category = 'Выберите категорию.'
  } else if (!category) {
    errors.category = 'Такой категории нет — обновите страницу.'
  } else if (category.type !== values.type) {
    errors.category = 'Категория не подходит к выбранному типу.'
  }

  if (!values.date) {
    errors.date = 'Укажите дату.'
  } else if (!isValidDate(values.date)) {
    errors.date = 'Неверная дата.'
  }

  const comment = String(values.comment ?? '').trim()
  if (comment.length > MAX_COMMENT_LENGTH) {
    errors.comment = `Комментарий не длиннее ${MAX_COMMENT_LENGTH} символов.`
  }

  return {
    errors,
    data: {
      amount: amount.value,
      category_id: categoryId,
      date: values.date,
      comment,
    },
  }
}

/**
 * Форма категории. Дубликат («Еда» расход уже есть) ловим заранее — сервер всё равно
 * ответит 409, но пользователю не придётся ждать запрос.
 */
export function validateCategoryForm(values, categories) {
  const errors = {}
  const name = String(values.name ?? '').trim()

  if (name === '') {
    errors.name = 'Введите название категории.'
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Название не длиннее ${MAX_NAME_LENGTH} символов.`
  } else {
    const wanted = name.toLocaleLowerCase('ru')
    const duplicate = categories.find(
      (item) => item.type === values.type && item.name.toLocaleLowerCase('ru') === wanted,
    )
    if (duplicate) errors.name = `Категория «${duplicate.name}» такого типа уже есть.`
  }

  return { errors, data: { name, type: values.type } }
}

/** Фильтры: диапазон дат не может быть перевёрнут. Возвращает текст ошибки или '' */
export function validateFilters(filters) {
  if (filters.from && filters.to && filters.from > filters.to) {
    return 'Дата «С» позже даты «По» — поменяйте их местами.'
  }
  return ''
}

export const hasErrors = (errors) => Object.keys(errors).length > 0
