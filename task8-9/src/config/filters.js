/**
 * Фильтры списка.
 *
 * Чтобы добавить новый фильтр, достаточно дописать сюда один объект.
 * Кнопка в Filters, отбор в браузере и запрос к серверу подхватят его сами.
 *
 * @typedef {Object} FilterOption
 * @property {string} id                       Уникальный ключ фильтра
 * @property {string} label                    Подпись на кнопке
 * @property {string} emptyText                Что показать, если под фильтр ничего не попало
 * @property {(task: import('../utils/tasks.js').Task) => boolean} test
 *   Отбор в браузере (режим «В браузере»)
 * @property {() => Record<string, string | number | boolean>} serverParams
 *   Тот же отбор, но параметрами запроса к json-server (режим «На сервере»).
 *   Синтаксис json-server 1.0: «поле=значение», «поле:gte=…» (≥), «поле:lt=…» (<).
 */

const DAY = 24 * 60 * 60 * 1000

/** Начало сегодняшнего дня (полночь по местному времени), мс */
function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

/** @type {FilterOption[]} */
export const FILTERS = [
  {
    id: 'all',
    label: 'Все',
    emptyText: 'Задач пока нет. Добавьте первую в поле выше.',
    test: () => true,
    serverParams: () => ({}),
  },
  {
    id: 'active',
    label: 'Активные',
    emptyText: 'Активных задач нет: всё сделано.',
    test: (task) => !task.completed,
    serverParams: () => ({ completed: false }),
  },
  {
    id: 'completed',
    label: 'Завершённые',
    emptyText: 'Выполненных задач пока нет.',
    test: (task) => task.completed,
    serverParams: () => ({ completed: true }),
  },
  {
    id: 'today',
    label: 'Сегодня',
    emptyText: 'Сегодня задач ещё не добавляли.',
    test: (task) => task.createdAt >= startOfToday(),
    serverParams: () => ({ 'createdAt:gte': startOfToday() }),
  },
  {
    id: 'stale',
    label: 'Висят неделю',
    emptyText: 'Нет невыполненных задач старше недели.',
    test: (task) => !task.completed && task.createdAt < Date.now() - 7 * DAY,
    serverParams: () => ({ completed: false, 'createdAt:lt': Date.now() - 7 * DAY }),
  },
]

export const DEFAULT_FILTER_ID = FILTERS[0].id

/** @param {string} id */
export function findFilter(id) {
  return FILTERS.find((filter) => filter.id === id) ?? FILTERS[0]
}

/**
 * Возвращает новый массив только с подходящими задачами. Исходный массив не меняется.
 * @param {import('../utils/tasks.js').Task[]} tasks
 * @param {string} filterId
 */
export function applyFilter(tasks, filterId) {
  return tasks.filter(findFilter(filterId).test)
}
