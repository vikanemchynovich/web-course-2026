/**
 * main.js — точка входа. Хранит состояние страницы, слушает события
 * и связывает запросы (api.js) с отрисовкой (ui.js).
 *
 * Важно: список операций фильтрует СЕРВЕР. При смене фильтра мы не перебираем массив,
 * а отправляем новый GET /transactions?type=…&category_id=…&from=…&to= —
 * сервер подставляет эти параметры в WHERE SQL-запроса и возвращает уже отобранные операции.
 */
import {
  API_URL,
  ApiError,
  buildTransactionsQuery,
  createCategory,
  createTransaction,
  deleteTransaction,
  getCategories,
  getTransactions,
  updateTransaction,
} from './api.js'
import * as ui from './ui.js'
import { hasErrors, validateCategoryForm, validateFilters, validateTransactionForm } from './validation.js'
import { EMPTY_FILTERS, loadSettings, saveSettings } from './settings.js'

const { dom } = ui
const settings = loadSettings()

const state = {
  categories: [], // с сервера: GET /categories
  transactions: [], // с сервера: GET /transactions с текущими фильтрами
  filters: settings.filters, // последний фильтр (из localStorage)
  theme: settings.theme,
  editing: null, // операция, открытая в форме для редактирования
  pendingDeleteId: null, // у какой карточки показан вопрос «Удалить?»
  listRequest: null, // AbortController текущего GET /transactions
}

/** В localStorage — только настройки интерфейса; данные живут на сервере */
function persistSettings() {
  saveSettings({ theme: state.theme, filters: state.filters })
}

const isFiltered = (filters) => Boolean(filters.type || filters.categoryId || filters.from || filters.to)

/* ---------- Ошибки ---------- */

/** Ошибку запроса превращаем в понятный заголовок и текст */
function describeError(error) {
  if (!(error instanceof ApiError)) {
    console.error(error) // ошибка в самом коде страницы — пригодится при отладке
    return { title: 'Что-то пошло не так', message: 'Попробуйте ещё раз или обновите страницу.' }
  }
  const titles = { 0: 'Нет связи с сервером', 400: 'Ошибка в данных (400)', 404: 'Не найдено (404)', 409: 'Уже существует (409)' }
  const title = titles[error.status] ?? (error.status >= 500 ? `Ошибка сервера (${error.status})` : `Ошибка ${error.status}`)
  return { title, message: error.message }
}

function reportError(error) {
  const { title, message } = describeError(error)
  ui.showToast(message, { kind: 'error', title })
  if (error instanceof ApiError && error.status === 0) ui.setServerStatus('offline', 'Нет связи с сервером')
}

/* ---------- Сводка: считаем на фронтенде по загруженному списку ---------- */

function calculateSummary(transactions) {
  // Считаем в копейках: 0.1 + 0.2 в дробных числах дало бы 0.30000000000000004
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

/* ---------- Отрисовка из состояния ---------- */

function renderList() {
  ui.renderTransactions(state.transactions, {
    pendingDeleteId: state.pendingDeleteId,
    editingId: state.editing?.id ?? null,
  })
}

function renderFilterCategories() {
  const selected = ui.renderFilterCategories(state.categories, state.filters.type, state.filters.categoryId)
  if (selected !== state.filters.categoryId) {
    // Сохранённой категории больше нет (или она другого типа) — убираем её из фильтра
    state.filters = { ...state.filters, categoryId: selected }
    persistSettings()
  }
}

/* ---------- Загрузка данных ---------- */

/** GET /categories → выпадающие списки в форме и в фильтре. Возвращает true, если получилось */
async function loadCategories() {
  try {
    state.categories = await getCategories()
    ui.renderFormCategories(state.categories, ui.getTransactionType(), dom.transactionCategory.value)
    renderFilterCategories()
    return true
  } catch (error) {
    const { title, message } = describeError(error)
    ui.setServerStatus('offline', title)
    dom.transactionCategory.replaceChildren(new Option('Категории не загрузились', ''))
    ui.renderListState('error', { message })
    return false
  }
}

/**
 * GET /transactions с текущими фильтрами. Ошибки не выбрасывает — показывает их в списке.
 * Предыдущий незавершённый запрос отменяется: иначе медленный старый ответ
 * мог бы прийти позже нового и показать операции не по тому фильтру.
 */
async function loadTransactions() {
  state.listRequest?.abort()
  const controller = new AbortController()
  state.listRequest = controller

  const filters = state.filters
  ui.setRequestUrl(`/transactions${buildTransactionsQuery(filters)}`)
  ui.renderListState('loading')

  try {
    const transactions = await getTransactions(filters, controller.signal)
    state.transactions = transactions
    renderList()
    ui.renderSummary(calculateSummary(transactions), isFiltered(filters))
    ui.renderListState(transactions.length === 0 ? 'empty' : 'none', { filtered: isFiltered(filters) })
    ui.setServerStatus('online', `Сервер на связи · ${API_URL.replace(/^https?:\/\//, '')}`)
    return true
  } catch (error) {
    if (error.name === 'AbortError') return false // запрос устарел — его место занял новый
    const { title, message } = describeError(error)
    state.transactions = []
    renderList()
    dom.summaryNote.textContent = 'Нет данных: список не загрузился'
    ui.renderListState('error', { message: `${title}. ${message}` })
    if (error instanceof ApiError && error.status === 0) ui.setServerStatus('offline', 'Нет связи с сервером')
    return false
  } finally {
    if (state.listRequest === controller) state.listRequest = null
  }
}

async function start() {
  ui.setServerStatus('loading', 'Подключаемся к серверу…')
  ui.renderListState('loading')
  if (await loadCategories()) await loadTransactions()
}

/* ---------- Форма операции: добавление и редактирование ---------- */

function exitEditMode() {
  state.editing = null
  ui.setEditMode(null)
  ui.resetTransactionForm(state.categories)
}

function startEditing(id) {
  const transaction = state.transactions.find((item) => item.id === id)
  if (!transaction) return
  state.editing = transaction
  state.pendingDeleteId = null
  ui.fillTransactionForm(transaction, state.categories)
  ui.showTransactionErrors({}, { focus: false })
  ui.setFormError(dom.transactionError, '')
  ui.setEditMode(transaction)
  renderList()
  ui.revealPanel(dom.transactionPanel, dom.transactionAmount)
}

/** Короткая подсветка карточки, которую только что добавили или изменили */
function flashCard(id) {
  dom.list.querySelector(`.tx[data-id="${id}"]`)?.classList.add('is-fresh')
}

async function onTransactionSubmit(event) {
  event.preventDefault()
  ui.setFormError(dom.transactionError, '')

  // 1. Клиентская проверка — только чтобы не ждать сервер из-за пустого поля
  const { data, errors } = validateTransactionForm(ui.readTransactionForm(), state.categories)
  ui.showTransactionErrors(errors)
  if (hasErrors(errors)) return

  // 2. Запрос. Сервер проверит всё ещё раз и при ошибке ответит 400/404 с текстом
  const editing = state.editing
  ui.setBusy(dom.transactionSubmit, true, editing ? 'Сохраняем…' : 'Добавляем…')
  try {
    const saved = editing ? await updateTransaction(editing.id, data) : await createTransaction(data)

    if (editing) {
      exitEditMode()
    } else {
      ui.clearTransactionInputs()
      dom.transactionAmount.focus()
    }

    await loadTransactions()
    const visible = state.transactions.some((item) => item.id === saved.id)
    if (visible) flashCard(saved.id)

    const what = `${saved.category_name}, ${saved.type === 'income' ? '+' : '−'}${ui.formatMoney(saved.amount)}`
    ui.showToast(
      visible ? what : `${what}. Под текущий фильтр операция не подходит, поэтому в списке её не видно.`,
      { kind: visible ? 'success' : 'info', title: editing ? 'Изменения сохранены' : 'Операция добавлена' },
    )
  } catch (error) {
    const { title, message } = describeError(error)
    ui.setFormError(dom.transactionError, `${title}: ${message}`)
    if (error instanceof ApiError && error.status === 404 && editing) {
      // Операцию уже удалили (например, в другой вкладке) — выходим из редактирования и обновляем список
      exitEditMode()
      ui.setFormError(dom.transactionError, `${title}: ${message}`)
      await loadTransactions()
    }
    if (error instanceof ApiError && error.status === 0) ui.setServerStatus('offline', 'Нет связи с сервером')
  } finally {
    ui.setBusy(dom.transactionSubmit, false)
  }
}

/* ---------- Удаление ---------- */

async function confirmDelete(id, button) {
  ui.setBusy(button, true, 'Удаляем…')
  try {
    await deleteTransaction(id)
    if (state.editing?.id === id) exitEditMode()
    state.pendingDeleteId = null
    await loadTransactions()
    ui.showToast('Операция удалена.', { kind: 'success', title: 'Готово' })
  } catch (error) {
    reportError(error)
    state.pendingDeleteId = null
    if (error instanceof ApiError && error.status === 404) await loadTransactions()
    else renderList()
  }
}

async function onListClick(event) {
  const button = event.target.closest('button[data-action]')
  if (!button) return
  const id = Number(button.dataset.id)

  switch (button.dataset.action) {
    case 'edit':
      startEditing(id)
      break
    case 'delete':
      state.pendingDeleteId = id
      renderList()
      ui.focusCardButton(id, 'cancel-delete')
      break
    case 'cancel-delete':
      state.pendingDeleteId = null
      renderList()
      ui.focusCardButton(id, 'delete')
      break
    case 'confirm-delete':
      await confirmDelete(id, button)
      break
    case 'retry':
      await start()
      break
    case 'reset-filters':
      resetFilters()
      break
  }
}

/* ---------- Своя категория ---------- */

async function onCategorySubmit(event) {
  event.preventDefault()
  ui.setFormError(dom.categoryError, '')

  const { data, errors } = validateCategoryForm(ui.readCategoryForm(), state.categories)
  ui.showCategoryErrors(errors)
  if (hasErrors(errors)) return

  ui.setBusy(dom.categorySubmit, true, 'Создаём…')
  try {
    const created = await createCategory(data)
    dom.categoryName.value = ''
    await loadCategories()

    // Новую категорию сразу выбираем в форме операции (при редактировании — только если тип совпадает)
    const canSelect = !state.editing || state.editing.type === created.type
    if (canSelect) {
      ui.setTransactionType(created.type)
      ui.renderFormCategories(state.categories, created.type, created.id)
      ui.clearFieldError(dom.transactionCategory)
    }
    ui.showToast(
      canSelect ? 'Она уже выбрана в форме операции.' : 'Её можно выбрать в форме операции.',
      { kind: 'success', title: `Категория «${created.name}» создана` },
    )
  } catch (error) {
    const { title, message } = describeError(error)
    ui.setFormError(dom.categoryError, `${title}: ${message}`)
  } finally {
    ui.setBusy(dom.categorySubmit, false)
  }
}

/* ---------- Фильтры: каждое изменение — новый запрос к серверу ---------- */

function applyFilters(filters) {
  const error = validateFilters(filters)
  ui.setFiltersError(error)
  if (error) return // перевёрнутый диапазон не отправляем — сервер всё равно ответил бы 400

  state.filters = filters
  persistSettings()
  loadTransactions()
}

function onFiltersChange(event) {
  const filters = ui.readFilters()
  if (event.target === dom.filterType) {
    // Сменился тип — категории другого типа в фильтре выключаются
    filters.categoryId = ui.renderFilterCategories(state.categories, filters.type, filters.categoryId)
  }
  applyFilters(filters)
}

function resetFilters() {
  ui.fillFilters(EMPTY_FILTERS)
  ui.renderFilterCategories(state.categories, '', '')
  applyFilters({ ...EMPTY_FILTERS })
}

function onQuickRange(event) {
  const chip = event.target.closest('[data-range]')
  if (!chip) return
  const range = ui.monthRange(chip.dataset.range === 'prev-month' ? -1 : 0)
  const filters = { ...ui.readFilters(), ...range }
  ui.fillFilters(filters)
  applyFilters(filters)
}

/* ---------- Подписки на события ---------- */

dom.transactionForm.addEventListener('submit', onTransactionSubmit)
dom.transactionCancel.addEventListener('click', () => {
  exitEditMode()
  renderList()
})

dom.transactionForm.addEventListener('change', (event) => {
  if (event.target.name === 'type') {
    // Расход ↔ доход: в списке остаются только категории выбранного типа
    ui.renderFormCategories(state.categories, event.target.value, dom.transactionCategory.value)
    ui.clearFieldError(dom.transactionCategory)
  }
})

// Ошибка у поля пропадает, как только его начинают исправлять
for (const form of [dom.transactionForm, dom.categoryForm]) {
  form.addEventListener('input', (event) => ui.clearFieldError(event.target))
  form.addEventListener('change', (event) => ui.clearFieldError(event.target))
}

dom.newCategoryLink.addEventListener('click', () => {
  ui.setCategoryFormType(ui.getTransactionType())
  ui.revealPanel(dom.categoryPanel, dom.categoryName)
})

dom.categoryForm.addEventListener('submit', onCategorySubmit)

dom.filtersForm.addEventListener('change', onFiltersChange)
dom.filtersForm.addEventListener('submit', (event) => event.preventDefault())
dom.filtersForm.addEventListener('reset', (event) => {
  event.preventDefault() // сбрасываем сами, чтобы сразу отправить запрос без фильтров
  resetFilters()
})
dom.quickRanges.addEventListener('click', onQuickRange)

dom.list.addEventListener('click', onListClick)
dom.listState.addEventListener('click', onListClick)
dom.list.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.pendingDeleteId !== null) {
    const id = state.pendingDeleteId
    state.pendingDeleteId = null
    renderList()
    ui.focusCardButton(id, 'delete')
  }
})

dom.themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark'
  ui.applyTheme(state.theme)
  persistSettings()
})

/* ---------- Старт ---------- */

ui.applyTheme(state.theme)
ui.fillFilters(state.filters)
dom.transactionDate.value = ui.todayISO()
start()
