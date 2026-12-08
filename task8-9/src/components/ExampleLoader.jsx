import { memo, useState } from 'react'
import { fetchExampleTodos } from '../api/jsonplaceholder.js'

/**
 * @typedef {Object} ExampleLoaderProps
 * @property {(tasks: import('../utils/tasks.js').Task[]) => void | Promise<void>} onImport
 *   Добавить загруженные задачи (функция из App; в режиме «На сервере» — асинхронная)
 */

/**
 * Кнопка «Загрузить примеры с JSONPlaceholder».
 * Загрузка идёт в обработчике клика, а не в useEffect: это действие пользователя, а не синхронизация.
 * Состояние «грузится / ошибка / готово» нужно только этой кнопке, поэтому оно хранится здесь.
 * @param {ExampleLoaderProps} props
 */
function ExampleLoader({ onImport }) {
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'done' | 'error'
  const [message, setMessage] = useState('')

  async function handleClick() {
    setStatus('loading')
    setMessage('')
    try {
      const tasks = await fetchExampleTodos(10)
      await onImport(tasks)
      setStatus('done')
      setMessage('Готово: примеры добавлены в список. Повторы не добавляются.')
    } catch (error) {
      setStatus('error')
      setMessage(error.message)
    }
  }

  return (
    <div className="examples">
      <button className="examples__button" type="button" onClick={handleClick} disabled={status === 'loading'}>
        {status === 'loading' ? 'Загрузка…' : 'Загрузить примеры с JSONPlaceholder'}
      </button>
      {message && (
        <p className={`examples__message examples__message--${status}`} role={status === 'error' ? 'alert' : 'status'}>
          {message}
        </p>
      )}
    </div>
  )
}

export default memo(ExampleLoader)
