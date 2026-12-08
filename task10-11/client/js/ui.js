/**
 * ui.js — всё, что касается отрисовки: элементы страницы, карточки операций, сводка,
 * выпадающие списки, ошибки у полей, уведомления, тема.
 * Модуль ничего не знает о сервере: получает готовые данные и рисует их.
 *
 * Пользовательский текст (комментарии, названия категорий) вставляется только через
 * textContent — даже «<script>» в комментарии останется просто текстом.
 */

/* ---------- Элементы страницы ---------- */

const byId = (id) => document.getElementById(id)

export const dom = {
  serverStatus: byId('server-status'),
  themeToggle: byId('theme-toggle'),

  transactionPanel: byId('transaction-panel'),
  transactionTitle: byId('transaction-form-title'),
  transactionForm: byId('transaction-form'),
  transactionCategory: byId('tx-category'),
  transactionAmount: byId('tx-amount'),
  transactionDate: byId('tx-date'),
  transactionSubmit: byId('transaction-submit'),
  transactionCancel: byId('transaction-cancel'),
  transactionError: byId('transaction-form-error'),
  newCategoryLink: byId('new-category-link'),

  categoryPanel: byId('category-panel'),
  categoryForm: byId('category-form'),
  categoryName: byId('cat-name'),
  categorySubmit: byId('category-submit'),
  categoryError: byId('category-form-error'),

  filtersForm: byId('filters-form'),
  filterType: byId('filter-type'),
  filterCategory: byId('filter-category'),
  filtersError: byId('filters-error'),
  requestUrl: byId('request-url'),
  quickRanges: document.querySelector('.quick-ranges'),

  summaryIncome: byId('summary-income'),
  summaryExpense: byId('summary-expense'),
  summaryBalance: byId('summary-balance'),
  summaryBalanceTile: byId('summary-balance-tile'),
  summaryNote: byId('summary-note'),

  list: byId('transaction-list'),
  listState: byId('list-state'),
  listCounter: byId('list-counter'),
  toasts: byId('toasts'),
}

/** Маленький помощник: el('p', { className: 'x' }, 'текст', другойЭлемент) */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'dataset') Object.assign(node.dataset, value)
    else if (key in node && !key.includes('-')) node[key] = value
    else node.setAttribute(key, value === true ? '' : value)
  }
  // null / false среди детей пропускаем — так удобно писать условные части: comment ? el(...) : null
  for (const child of children.flat()) {
    if (child !== null && child !== undefined && child !== false) node.append(child)
  }
  return node
}

/* ---------- Форматирование ---------- */

const moneyFormat = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' })
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
const TYPE_LABELS = { income: 'Доход', expense: 'Расход' }
const TYPE_GROUP_LABELS = { income: 'Доходы', expense: 'Расходы' }

export const formatMoney = (amount) => moneyFormat.format(amount)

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
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const last = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0)
  return { from: toISODate(first), to: toISODate(last) }
}

/** Сумма для поля ввода: 1500.5 → '1500,50', 85000 → '85000' */
export function amountToInput(amount) {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace('.', ',')
}

/** Категории по типам без фильтрации массива: { income: [...], expense: [...] } */
function groupByType(categories) {
  const groups = { expense: [], income: [] }
  for (const category of categories) groups[category.type]?.push(category)
  return groups
}

/* ---------- Тема и статус сервера ---------- */

export function applyTheme(theme) {
  const isDark = theme === 'dark'
  document.documentElement.dataset.theme = theme
  dom.themeToggle.setAttribute('aria-pressed', String(isDark))
  dom.themeToggle.querySelector('.theme-toggle__icon').textContent = isDark ? '☀' : '☾'
  dom.themeToggle.querySelector('.theme-toggle__text').textContent = isDark ? 'Светлая тема' : 'Тёмная тема'
}

/** state: 'loading' | 'online' | 'offline' */
export function setServerStatus(state, text) {
  dom.serverStatus.dataset.state = state
  dom.serverStatus.querySelector('.server-status__text').textContent = text
}

/* ---------- Выпадающие списки категорий ---------- */

/** Категории в форме операции: только подходящего типа (расход → расходные категории) */
export function renderFormCategories(categories, type, selectedId = '') {
  const select = dom.transactionCategory
  const options = groupByType(categories)[type] ?? []
  const keep = options.some((category) => String(category.id) === String(selectedId))

  select.replaceChildren(
    el('option', { value: '' }, options.length ? 'Выберите категорию' : 'Нет категорий этого типа'),
    ...options.map((category) => el('option', { value: String(category.id) }, category.name)),
  )
  select.value = keep ? String(selectedId) : ''
}

/**
 * Категории в фильтре: группами «Расходы / Доходы». Если выбран тип,
 * категории другого типа выключаются — с ними сервер всё равно вернул бы пустой список.
 * Возвращает итоговое выбранное значение (сбрасывается, если стало недоступно).
 */
export function renderFilterCategories(categories, filterType, selectedId = '') {
  const select = dom.filterCategory
  const groups = groupByType(categories)
  let keep = false

  const optgroups = []
  for (const [type, items] of Object.entries(groups)) {
    if (items.length === 0) continue
    const disabled = Boolean(filterType) && filterType !== type
    const options = items.map((category) => {
      const value = String(category.id)
      if (value === String(selectedId) && !disabled) keep = true
      return el('option', { value, disabled }, category.name)
    })
    optgroups.push(el('optgroup', { label: TYPE_GROUP_LABELS[type] }, options))
  }

  select.replaceChildren(el('option', { value: '' }, 'Все категории'), ...optgroups)
  select.value = keep ? String(selectedId) : ''
  return select.value
}

/* ---------- Список операций ---------- */

function transactionCard(transaction, { pendingDeleteId, editingId }) {
  const { id, type, amount, date, comment, category_name: categoryName } = transaction
  const isIncome = type === 'income'
  const isConfirming = id === pendingDeleteId

  const actions = isConfirming
    ? el(
        'div',
        { className: 'tx__actions tx__actions--confirm' },
        el('span', { className: 'tx__confirm-text' }, 'Удалить операцию?'),
        el('button', { type: 'button', className: 'button button--small button--danger', dataset: { action: 'confirm-delete', id } }, 'Да, удалить'),
        el('button', { type: 'button', className: 'button button--small button--ghost', dataset: { action: 'cancel-delete', id } }, 'Нет'),
      )
    : el(
        'div',
        { className: 'tx__actions' },
        el('button', { type: 'button', className: 'icon-button', dataset: { action: 'edit', id }, 'aria-label': `Изменить операцию «${categoryName}» от ${formatDate(date)}` }, '✎ Изменить'),
        el('button', { type: 'button', className: 'icon-button icon-button--danger', dataset: { action: 'delete', id }, 'aria-label': `Удалить операцию «${categoryName}» от ${formatDate(date)}` }, '✕ Удалить'),
      )

  return el(
    'li',
    {
      className: `tx tx--${type}${id === editingId ? ' is-editing' : ''}${isConfirming ? ' is-confirming' : ''}`,
      dataset: { id },
    },
    el('span', { className: 'tx__badge' }, TYPE_LABELS[type]),
    el('p', { className: 'tx__amount' }, `${isIncome ? '+' : '−'}${formatMoney(amount)}`),
    el(
      'p',
      { className: 'tx__meta' },
      el('span', { className: 'tx__category' }, categoryName),
      el('time', { className: 'tx__date', dateTime: date }, formatDate(date)),
    ),
    comment ? el('p', { className: 'tx__comment' }, comment) : null,
    actions,
  )
}

export function renderTransactions(transactions, { pendingDeleteId = null, editingId = null } = {}) {
  dom.list.replaceChildren(...transactions.map((item) => transactionCard(item, { pendingDeleteId, editingId })))
  dom.listCounter.textContent = String(transactions.length)
}

/** Кнопка в карточке получает фокус после перерисовки (для клавиатуры) */
export function focusCardButton(id, action) {
  dom.list.querySelector(`[data-id="${id}"][data-action="${action}"]`)?.focus()
}

/**
 * Состояние списка над карточками.
 * kind: 'loading' | 'empty' | 'error' | 'none'
 */
export function renderListState(kind, { message = '', filtered = false } = {}) {
  dom.list.setAttribute('aria-busy', String(kind === 'loading'))
  dom.list.classList.toggle('is-stale', kind === 'loading' && dom.list.children.length > 0)

  const box = dom.listState
  box.dataset.kind = kind
  if (kind === 'none') return box.replaceChildren()

  if (kind === 'loading') {
    // Пока список уже есть, показываем только маленький индикатор над ним
    return box.replaceChildren(el('p', { className: 'list-state__loading' }, el('span', { className: 'spinner', 'aria-hidden': 'true' }), 'Загружаем операции…'))
  }
  if (kind === 'empty') {
    return box.replaceChildren(
      el('p', { className: 'list-state__title' }, filtered ? 'Под фильтр ничего не попало' : 'Операций пока нет'),
      el('p', { className: 'list-state__text' }, filtered ? 'Измените условия или сбросьте фильтры.' : 'Добавьте первую операцию в форме слева.'),
      filtered ? el('button', { type: 'button', className: 'button button--small button--secondary', dataset: { action: 'reset-filters' } }, 'Сбросить фильтры') : null,
    )
  }
  return box.replaceChildren(
    el('p', { className: 'list-state__title' }, 'Не удалось загрузить операции'),
    el('p', { className: 'list-state__text' }, message),
    el('button', { type: 'button', className: 'button button--small button--primary', dataset: { action: 'retry' } }, 'Повторить'),
  )
}

/* ---------- Сводка ---------- */

/** totals: { income, expense, balance, count } — посчитаны в main.js по загруженному списку */
export function renderSummary({ income, expense, balance, count }, filtered) {
  dom.summaryIncome.textContent = formatMoney(income)
  dom.summaryExpense.textContent = formatMoney(expense)
  // Знак ставим сами: Intl пишет дефис «-», а в карточках настоящий минус «−»
  const sign = balance > 0 ? '+' : balance < 0 ? '−' : ''
  dom.summaryBalance.textContent = `${sign}${formatMoney(Math.abs(balance))}`
  dom.summaryBalanceTile.dataset.sign = balance < 0 ? 'negative' : 'positive'
  const operations = `${count} ${plural(count, 'операции', 'операциям', 'операциям')}`
  dom.summaryNote.textContent = filtered ? `Итого по ${operations} под фильтром` : `Итого по ${operations}`
}

/** plural(5, 'операция', 'операции', 'операций') → 'операций' */
function plural(count, one, few, many) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

/* ---------- Фильтры ---------- */

export function readFilters() {
  const data = new FormData(dom.filtersForm)
  return {
    type: String(data.get('type') ?? ''),
    categoryId: String(data.get('category_id') ?? ''),
    from: String(data.get('from') ?? ''),
    to: String(data.get('to') ?? ''),
  }
}

export function fillFilters(filters) {
  const form = dom.filtersForm.elements
  form.type.value = filters.type
  form.category_id.value = filters.categoryId
  form.from.value = filters.from
  form.to.value = filters.to
}

export function setRequestUrl(path) {
  dom.requestUrl.textContent = path
}

export function setFiltersError(message) {
  dom.filtersError.textContent = message
  dom.filtersForm.elements.from.toggleAttribute('aria-invalid', Boolean(message))
  dom.filtersForm.elements.to.toggleAttribute('aria-invalid', Boolean(message))
}

/* ---------- Формы: значения, ошибки, режим редактирования ---------- */

const TRANSACTION_FIELDS = { amount: 'tx-amount', category: 'tx-category', date: 'tx-date', comment: 'tx-comment' }
const CATEGORY_FIELDS = { name: 'cat-name' }

export function readTransactionForm() {
  const data = new FormData(dom.transactionForm)
  return {
    type: String(data.get('type')),
    amount: String(data.get('amount') ?? ''),
    categoryId: String(data.get('category_id') ?? ''),
    date: String(data.get('date') ?? ''),
    comment: String(data.get('comment') ?? ''),
  }
}

export function readCategoryForm() {
  const data = new FormData(dom.categoryForm)
  return { name: String(data.get('name') ?? ''), type: String(data.get('type')) }
}

export const getTransactionType = () => dom.transactionForm.elements.type.value
export const setTransactionType = (type) => { dom.transactionForm.elements.type.value = type }
export const setCategoryFormType = (type) => { dom.categoryForm.elements.type.value = type }

/** Ошибки у полей: подпись под полем + aria-invalid; первое ошибочное поле получает фокус */
function showFieldErrors(fields, errors, { focus = true } = {}) {
  let first = null
  for (const [name, inputId] of Object.entries(fields)) {
    const input = byId(inputId)
    const message = errors[name] ?? ''
    byId(`${inputId}-error`).textContent = message
    input.toggleAttribute('aria-invalid', Boolean(message))
    if (message && !first) first = input
  }
  if (focus) first?.focus()
}

export const showTransactionErrors = (errors, options) => showFieldErrors(TRANSACTION_FIELDS, errors, options)
export const showCategoryErrors = (errors, options) => showFieldErrors(CATEGORY_FIELDS, errors, options)

/** Убрать ошибку у одного поля, как только пользователь начал его исправлять */
export function clearFieldError(input) {
  if (!input?.id) return
  const message = byId(`${input.id}-error`)
  if (message) message.textContent = ''
  input.removeAttribute('aria-invalid')
}

/** Ошибка формы целиком (ответ сервера); повторная ошибка снова «встряхивает» блок */
export function setFormError(box, message) {
  box.textContent = message
  box.classList.remove('shake')
  if (message) {
    void box.offsetWidth // перезапуск CSS-анимации
    box.classList.add('shake')
  }
}

/** Кнопка на время запроса: выключена, с другим текстом, чтобы не отправить форму дважды */
export function setBusy(button, busy, busyText) {
  if (busy) {
    button.dataset.idleText = button.textContent
    button.textContent = busyText
  } else if (button.dataset.idleText) {
    button.textContent = button.dataset.idleText
  }
  button.disabled = busy
  button.setAttribute('aria-busy', String(busy))
}

/** Заполнить форму данными операции для редактирования */
export function fillTransactionForm(transaction, categories) {
  const form = dom.transactionForm.elements
  setTransactionType(transaction.type)
  renderFormCategories(categories, transaction.type, transaction.category_id)
  form.amount.value = amountToInput(transaction.amount)
  form.date.value = transaction.date
  form.comment.value = transaction.comment ?? ''
}

/** После добавления: сумма и комментарий очищаются, тип, категория и дата остаются — удобно вводить подряд */
export function clearTransactionInputs() {
  const form = dom.transactionForm.elements
  form.amount.value = ''
  form.comment.value = ''
}

export function resetTransactionForm(categories) {
  dom.transactionForm.reset()
  dom.transactionDate.value = todayISO()
  renderFormCategories(categories, getTransactionType())
  showTransactionErrors({}, { focus: false })
  setFormError(dom.transactionError, '')
}

/** Режим формы: добавление (transaction = null) или редактирование */
export function setEditMode(transaction) {
  const editing = Boolean(transaction)
  dom.transactionPanel.classList.toggle('is-editing', editing)
  dom.transactionTitle.textContent = editing ? `Редактирование операции №${transaction.id}` : 'Новая операция'
  dom.transactionCancel.hidden = !editing

  // Если кнопка сейчас занята запросом («Сохраняем…»), новый текст она получит, когда запрос закончится
  const label = editing ? 'Сохранить изменения' : 'Добавить операцию'
  if (dom.transactionSubmit.disabled) dom.transactionSubmit.dataset.idleText = label
  else dom.transactionSubmit.textContent = label
}

/** Плавно показать форму (на телефоне она может быть далеко вверху) */
export function revealPanel(panel, focusTarget) {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  panel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  focusTarget?.focus({ preventScroll: true })
}

/* ---------- Уведомления ---------- */

const MAX_TOASTS = 4

/**
 * kind: 'success' | 'error' | 'info'. Ошибки висят дольше и закрываются крестиком.
 * title — короткий заголовок, например «Ошибка 400».
 */
export function showToast(message, { kind = 'success', title = '' } = {}) {
  const close = el('button', { type: 'button', className: 'toast__close', 'aria-label': 'Закрыть уведомление' }, '✕')
  const toast = el(
    'div',
    { className: `toast toast--${kind}`, role: kind === 'error' ? 'alert' : 'status' },
    el('div', { className: 'toast__body' }, title ? el('strong', { className: 'toast__title' }, title) : null, el('p', { className: 'toast__text' }, message)),
    close,
  )

  const remove = () => {
    clearTimeout(timer)
    toast.classList.add('is-leaving')
    setTimeout(() => toast.remove(), 200)
  }
  const timer = setTimeout(remove, kind === 'error' ? 9000 : 4000)
  close.addEventListener('click', remove)

  dom.toasts.append(toast)
  while (dom.toasts.children.length > MAX_TOASTS) dom.toasts.firstElementChild.remove()
}
