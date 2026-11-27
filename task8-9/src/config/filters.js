/**
 * Фильтры списка.
 *
 * Чтобы добавить новый фильтр, достаточно дописать сюда один объект —
 * кнопка в Filters и логика отбора в App подхватят его сами.
 *
 * @typedef {Object} FilterOption
 * @property {string} id                       Уникальный ключ фильтра
 * @property {string} label                    Подпись на кнопке
 * @property {string} emptyText                Что показать, если под фильтр ничего не попало
 * @property {(task: import('../utils/tasks.js').Task) => boolean} test  Показывать ли задачу
 */

const DAY = 24 * 60 * 60 * 1000

function isToday(timestamp) {
  return new Date(timestamp).toDateString() === new Date().toDateString()
}

/** @type {FilterOption[]} */
export const FILTERS = [
  {
    id: 'all',
    label: 'Все',
    emptyText: 'Задач пока нет. Добавьте первую в поле выше.',
    test: () => true,
  },
  {
    id: 'active',
    label: 'Активные',
    emptyText: 'Активных задач нет: всё сделано.',
    test: (task) => !task.completed,
  },
  {
    id: 'completed',
    label: 'Завершённые',
    emptyText: 'Выполненных задач пока нет.',
    test: (task) => task.completed,
  },
  {
    id: 'today',
    label: 'Сегодня',
    emptyText: 'Сегодня задач ещё не добавляли.',
    test: (task) => isToday(task.createdAt),
  },
  {
    id: 'stale',
    label: 'Висят неделю',
    emptyText: 'Нет невыполненных задач старше недели.',
    test: (task) => !task.completed && Date.now() - task.createdAt > 7 * DAY,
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
