/** Форматирование денег и дат — общее для всех компонентов */

const moneyFormat = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })

export const TYPE_LABELS = { income: 'Доход', expense: 'Расход' }
export const TYPE_GROUP_LABELS = { income: 'Доходы', expense: 'Расходы' }

export const formatMoney = (amount) => moneyFormat.format(amount)

/** Сумма со знаком: +85 000,00 ₽ / −1 500,50 ₽ (настоящий минус, а не дефис) */
export function formatSigned(amount, sign) {
  const symbol = sign > 0 ? '+' : sign < 0 ? '−' : ''
  return `${symbol}${formatMoney(Math.abs(amount))}`
}

/** '2026-12-01' → '1 декабря 2026 г.' (дату собираем из частей, чтобы часовой пояс не сдвинул день) */
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return dateFormat.format(new Date(year, month - 1, day))
}

/** Дата в формате YYYY-MM-DD по местному времени (toISOString дал бы дату по UTC) */
export function toISODate(date) {
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const todayISO = () => toISODate(new Date())

/** Первый и последний день месяца: offset 0 — текущий, -1 — прошлый */
export function monthRange(offset) {
  const now = new Date()
  return {
    from: toISODate(new Date(now.getFullYear(), now.getMonth() + offset, 1)),
    to: toISODate(new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)),
  }
}

/** Сумма для поля ввода: 1500.5 → '1500,50', 85000 → '85000' */
export function amountToInput(amount) {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace('.', ',')
}

/** plural(5, 'операция', 'операции', 'операций') → 'операций' */
export function plural(count, one, few, many) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

/** Категории по типам без фильтрации массива: { expense: [...], income: [...] } */
export function groupByType(categories) {
  const groups = { expense: [], income: [] }
  for (const category of categories) groups[category.type]?.push(category)
  return groups
}
