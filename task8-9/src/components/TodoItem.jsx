import { memo, useRef, useState } from 'react'
import { MAX_TASK_LENGTH } from '../utils/tasks.js'

/**
 * @typedef {Object} TodoItemProps
 * @property {import('../utils/tasks.js').Task} task          Задача
 * @property {(id: string) => void} onToggle                  Отметить / снять отметку (функция из App)
 * @property {(id: string) => void} onDelete                  Удалить (функция из App)
 * @property {(id: string, text: string) => void} onEdit      Сохранить новый текст (функция из App)
 */

/**
 * Одна задача.
 * В своём состоянии хранит только то, что нужно ей одной: открыт ли режим правки и черновик текста.
 * Сама задача (текст, выполнена ли) приходит из App через props, а изменения уходят обратно через onToggle / onDelete / onEdit.
 * @param {TodoItemProps} props
 */
function TodoItem({ task, onToggle, onDelete, onEdit }) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(task.text)
  const skipBlurSave = useRef(false)

  function startEditing() {
    setDraft(task.text)
    setIsEditing(true)
  }

  function saveEditing() {
    const text = draft.trim()
    // Пустой текст не сохраняем — остаётся прежний
    if (text !== '' && text !== task.text) {
      onEdit(task.id, text)
    }
    setIsEditing(false)
  }

  function cancelEditing() {
    skipBlurSave.current = true // поле сейчас пропадёт и может прислать blur — его не сохраняем
    setDraft(task.text)
    setIsEditing(false)
  }

  function handleBlur() {
    if (skipBlurSave.current) {
      skipBlurSave.current = false
      return
    }
    saveEditing()
  }

  function handleEditKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault()
      saveEditing()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancelEditing()
    }
  }

  const itemClass = ['task', task.completed && 'completed', isEditing && 'is-editing'].filter(Boolean).join(' ')

  if (isEditing) {
    return (
      <li className={itemClass}>
        <label className="visually-hidden" htmlFor={`edit-${task.id}`}>
          Новый текст задачи
        </label>
        <input
          id={`edit-${task.id}`}
          className="task__edit"
          type="text"
          value={draft}
          maxLength={MAX_TASK_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleEditKeyDown}
          onBlur={handleBlur}
          autoFocus
        />
        <button
          className="task__button task__button--save"
          type="button"
          // mousedown не забирает фокус у поля, поэтому сохранение не сработает дважды
          onMouseDown={(event) => event.preventDefault()}
          onClick={saveEditing}
        >
          Готово
        </button>
      </li>
    )
  }

  return (
    <li className={itemClass}>
      <label className="task__label">
        <input
          className="task__checkbox"
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
        />
        <span className="task__text">{task.text}</span>
      </label>
      <button
        className="task__button task__button--edit"
        type="button"
        onClick={startEditing}
        aria-label={`Изменить задачу «${task.text}»`}
        title="Изменить"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
        </svg>
      </button>
      <button
        className="task__button task__button--delete"
        type="button"
        onClick={() => onDelete(task.id)}
        aria-label={`Удалить задачу «${task.text}»`}
      >
        Удалить
      </button>
    </li>
  )
}

export default memo(TodoItem)
