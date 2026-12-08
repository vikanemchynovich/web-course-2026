import { memo } from 'react'

/**
 * @typedef {Object} FiltersProps
 * @property {import('../config/filters.js').FilterOption[]} filters  Список фильтров из config/filters.js
 * @property {string} activeId                                         Выбранный фильтр
 * @property {(id: string) => void} onChange                           Выбрать фильтр (функция из App)
 */

/**
 * Кнопки фильтров. Кнопки строятся из массива filters,
 * поэтому новый фильтр в config/filters.js появляется здесь без правок компонента.
 * @param {FiltersProps} props
 */
function Filters({ filters, activeId, onChange }) {
  return (
    <div className="filters" role="group" aria-label="Какие задачи показывать">
      {filters.map((filter) => {
        const isActive = filter.id === activeId
        return (
          <button
            key={filter.id}
            type="button"
            className={`filters__button ${isActive ? 'is-active' : ''}`}
            aria-pressed={isActive}
            onClick={() => onChange(filter.id)}
          >
            {filter.label}
          </button>
        )
      })}
    </div>
  )
}

export default memo(Filters)
