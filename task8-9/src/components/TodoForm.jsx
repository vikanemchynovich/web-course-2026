import { memo, useId, useState } from 'react'
import { MAX_TASK_LENGTH, validateTaskText } from '../utils/tasks.js'

/**
 * @typedef {Object} TodoFormProps
 * @property {(text: string, completed: boolean) => boolean | Promise<boolean>} onAdd
 *   Добавить задачу (функция из App). Возвращает true, если задача сохранилась
 *   (в режиме «На сервере» — промис, который выполнится после ответа сервера).
 */

/**
 * Форма добавления: поле ввода, выбор типа задачи (невыполненная / выполненная) и кнопка «Добавить».
 * Текст поля хранится здесь, а не в App: пока человек печатает, перерисовывается только форма.
 * @param {TodoFormProps} props
 */
function TodoForm({ onAdd }) {
  const [text, setText] = useState('')
  const [isCompleted, setIsCompleted] = useState(false)
  const [error, setError] = useState('')
  const [shakeCount, setShakeCount] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const id = useId()

  async function handleSubmit(event) {
    event.preventDefault() // и клик по кнопке, и Enter в поле приходят сюда
    if (isSaving) return
    const message = validateTaskText(text)
    if (message) {
      setError(message)
      setShakeCount((count) => count + 1)
      return
    }
    setIsSaving(true)
    const saved = await onAdd(text, isCompleted)
    setIsSaving(false)
    // Поле очищаем, только если задача действительно сохранилась — иначе текст не потеряется
    if (saved !== false) {
      setText('')
      setError('')
    }
  }

  function handleTextChange(event) {
    setText(event.target.value)
    if (error && event.target.value.trim() !== '') setError('')
  }

  // Две одинаковые анимации по очереди — так «встряска» повторяется при каждой новой ошибке
  const shakeClass = shakeCount === 0 ? '' : shakeCount % 2 === 1 ? 'shake-a' : 'shake-b'
  const inputClass = ['add-form__input', error && 'is-invalid', shakeClass].filter(Boolean).join(' ')

  return (
    <form className="add-form" onSubmit={handleSubmit} noValidate>
      <div className="add-form__row">
        <label className="visually-hidden" htmlFor={`${id}-text`}>
          Текст новой задачи
        </label>
        <input
          id={`${id}-text`}
          className={inputClass}
          type="text"
          value={text}
          onChange={handleTextChange}
          placeholder="Что нужно сделать?"
          maxLength={MAX_TASK_LENGTH}
          autoComplete="off"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={`${id}-error`}
        />
        <button className="add-form__button" type="submit" disabled={isSaving}>
          {isSaving ? 'Сохраняю…' : 'Добавить'}
        </button>
      </div>

      <fieldset className="type-switch">
        <legend className="visually-hidden">Тип новой задачи</legend>
        <label className={`type-switch__option ${!isCompleted ? 'is-checked' : ''}`}>
          <input
            className="visually-hidden"
            type="radio"
            name={`${id}-type`}
            checked={!isCompleted}
            onChange={() => setIsCompleted(false)}
          />
          Невыполненная
        </label>
        <label className={`type-switch__option ${isCompleted ? 'is-checked' : ''}`}>
          <input
            className="visually-hidden"
            type="radio"
            name={`${id}-type`}
            checked={isCompleted}
            onChange={() => setIsCompleted(true)}
          />
          Уже выполненная
        </label>
      </fieldset>

      <p className="add-form__error" id={`${id}-error`} aria-live="assertive">
        {error}
      </p>
    </form>
  )
}

export default memo(TodoForm)
