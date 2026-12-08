/**
 * Сортировки списка.
 *
 * Чтобы добавить новую сортировку, достаточно дописать сюда один объект.
 * Пункт в выпадающем списке, сортировка в браузере и запрос к серверу появятся автоматически.
 *
 * @typedef {Object} SortOption
 * @property {string} id      Уникальный ключ
 * @property {string} label   Подпись в выпадающем списке
 * @property {(a: import('../utils/tasks.js').Task, b: import('../utils/tasks.js').Task) => number} compare
 *   Функция сравнения для Array.prototype.sort (режим «В браузере»)
 * @property {{ _sort: string }} serverParams
 *   Та же сортировка для json-server (режим «На сервере»): «_sort=поле» — по возрастанию, «_sort=-поле» — по убыванию
 */

// Сравнение строк по правилам языка: «ё» рядом с «е», регистр не важен, «задача 2» раньше «задача 10»
const collator = new Intl.Collator(['ru', 'en'], { sensitivity: 'base', numeric: true })

/** @type {SortOption[]} */
export const SORTS = [
  {
    id: 'newest',
    label: 'Сначала новые',
    compare: (a, b) => b.createdAt - a.createdAt,
    serverParams: { _sort: '-createdAt' },
  },
  {
    id: 'oldest',
    label: 'Сначала старые',
    compare: (a, b) => a.createdAt - b.createdAt,
    serverParams: { _sort: 'createdAt' },
  },
  {
    id: 'az',
    label: 'По алфавиту: А → Я',
    compare: (a, b) => collator.compare(a.text, b.text),
    serverParams: { _sort: 'text' },
  },
  {
    id: 'za',
    label: 'По алфавиту: Я → А',
    compare: (a, b) => collator.compare(b.text, a.text),
    serverParams: { _sort: '-text' },
  },
]

export const DEFAULT_SORT_ID = SORTS[0].id

/** @param {string} id */
export function findSort(id) {
  return SORTS.find((sort) => sort.id === id) ?? SORTS[0]
}

/**
 * Возвращает НОВЫЙ отсортированный массив. Исходный не мутируется:
 * сначала копия [...tasks], и только её сортируем.
 * @param {import('../utils/tasks.js').Task[]} tasks
 * @param {string} sortId
 */
export function applySort(tasks, sortId) {
  return [...tasks].sort(findSort(sortId).compare)
}
