import { useState } from 'react'
import TodoForm from './components/TodoForm.jsx'
import Stats from './components/Stats.jsx'
import Filters from './components/Filters.jsx'
import TodoList from './components/TodoList.jsx'
import { FILTERS, DEFAULT_FILTER_ID, applyFilter, findFilter } from './config/filters.js'
import { createTask, countTasks } from './utils/tasks.js'

/**
 * Корневой компонент. Здесь живёт всё общее состояние: задачи и выбранный фильтр.
 * Дочерним компонентам данные уходят через props, а изменения возвращаются через функции-колбэки.
 * (Часть 1: без оптимизаций рендера — они появятся в части 2.)
 */
export default function App() {
  const [tasks, setTasks] = useState([])
  const [filterId, setFilterId] = useState(DEFAULT_FILTER_ID)

  function addTask(text, completed) {
    setTasks((prev) => [...prev, createTask(text, completed)])
  }

  function toggleTask(id) {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)))
  }

  function deleteTask(id) {
    setTasks((prev) => prev.filter((task) => task.id !== id))
  }

  function editTask(id, text) {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, text } : task)))
  }

  const visibleTasks = applyFilter(tasks, filterId)
  const { total, active, completed } = countTasks(tasks)
  const emptyText = tasks.length === 0 ? FILTERS[0].emptyText : findFilter(filterId).emptyText

  return (
    <main className="app">
      <h1 className="app__title">Список задач</h1>

      <TodoForm onAdd={addTask} />

      <Stats total={total} active={active} completed={completed} />

      <div className="toolbar">
        <Filters filters={FILTERS} activeId={filterId} onChange={setFilterId} />
      </div>

      <TodoList
        tasks={visibleTasks}
        emptyText={emptyText}
        onToggle={toggleTask}
        onDelete={deleteTask}
        onEdit={editTask}
      />
    </main>
  )
}
