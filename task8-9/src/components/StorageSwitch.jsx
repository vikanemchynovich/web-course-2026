import { memo } from 'react'

/**
 * @typedef {Object} StorageSwitchProps
 * @property {'local' | 'server'} mode                Где сейчас хранятся задачи
 * @property {(mode: 'local' | 'server') => void} onChange  Переключить (функция из App)
 */

const MODES = [
  { id: 'local', label: 'В браузере' },
  { id: 'server', label: 'На сервере (json-server)' },
]

/**
 * Переключатель хранилища: localStorage или json-server.
 * @param {StorageSwitchProps} props
 */
function StorageSwitch({ mode, onChange }) {
  return (
    <div className="storage" role="group" aria-label="Где хранить задачи">
      <span className="storage__label">Хранить задачи:</span>
      {MODES.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`storage__button ${mode === item.id ? 'is-active' : ''}`}
          aria-pressed={mode === item.id}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export default memo(StorageSwitch)
