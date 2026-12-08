import { memo } from 'react'
import TodoItem from './TodoItem.jsx'

/**
 * @typedef {Object} TodoListProps
 * @property {import('../utils/tasks.js').Task[]} tasks       Задачи, которые нужно показать (уже отфильтрованы и отсортированы)
 * @property {string} emptyText                               Текст для пустого списка
 * @property {(id: string) => void} onToggle                  Отметить / снять отметку
 * @property {(id: string) => void} onDelete                  Удалить
 * @property {(id: string, text: string) => void} onEdit      Изменить текст
 */

/**
 * Список задач. Сам ничего не хранит: всё получает через props и передаёт в TodoItem.
 * key — это id задачи, а не индекс: при сортировке и фильтрации React не путает задачи.
 * @param {TodoListProps} props
 */
function TodoList({ tasks, emptyText, onToggle, onDelete, onEdit }) {
  if (tasks.length === 0) {
    return <p className="empty">{emptyText}</p>
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TodoItem key={task.id} task={task} onToggle={onToggle} onDelete={onDelete} onEdit={onEdit} />
      ))}
    </ul>
  )
}

export default memo(TodoList)
