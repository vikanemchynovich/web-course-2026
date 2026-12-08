import { memo } from 'react'

/**
 * @typedef {Object} ServerStatusProps
 * @property {'idle' | 'loading' | 'ready' | 'error'} status  Состояние связи с json-server
 * @property {string} error                                    Текст ошибки (если есть)
 * @property {() => void} onRetry                              Перечитать список (функция из App)
 */

/**
 * Строка состояния режима «На сервере»: идёт загрузка, всё в порядке или ошибка с кнопкой повтора.
 * @param {ServerStatusProps} props
 */
function ServerStatus({ status, error, onRetry }) {
  if (status === 'error') {
    return (
      <div className="server-status server-status--error" role="alert">
        <p>{error}</p>
        <button className="server-status__retry" type="button" onClick={onRetry}>
          Попробовать снова
        </button>
      </div>
    )
  }

  return (
    <p className="server-status" role="status">
      {status === 'loading' ? (
        <>
          <span className="spinner" aria-hidden="true" />
          Синхронизация с сервером…
        </>
      ) : (
        'Данные из db.json, фильтр и сортировка выполняются на сервере.'
      )}
    </p>
  )
}

export default memo(ServerStatus)
