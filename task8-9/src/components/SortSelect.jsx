import { memo, useId } from 'react'

/**
 * @typedef {Object} SortSelectProps
 * @property {import('../config/sorts.js').SortOption[]} sorts  Список сортировок из config/sorts.js
 * @property {string} value                                      Выбранная сортировка
 * @property {(id: string) => void} onChange                     Выбрать сортировку (функция из App)
 */

/**
 * Выпадающий список сортировок. Пункты строятся из массива sorts.
 * @param {SortSelectProps} props
 */
function SortSelect({ sorts, value, onChange }) {
  const id = useId()
  return (
    <div className="sort">
      <label className="sort__label" htmlFor={id}>
        Сортировка
      </label>
      <select id={id} className="sort__select" value={value} onChange={(event) => onChange(event.target.value)}>
        {sorts.map((sort) => (
          <option key={sort.id} value={sort.id}>
            {sort.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default memo(SortSelect)
