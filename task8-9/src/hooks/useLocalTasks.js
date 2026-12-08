import { useCallback, useEffect, useState } from 'react'
import { createTask } from '../utils/tasks.js'
import { loadTasks, saveTasks } from '../utils/storage.js'

/**
 * Задачи, которые хранятся в браузере (localStorage).
 *
 * Это пользовательский хук: он вызывается внутри App, поэтому его useState —
 * это состояние самого App. Хук просто выносит логику, чтобы App оставался коротким.
 */
export function useLocalTasks() {
  // Восстановление при загрузке: функция-инициализатор читает localStorage один раз, при первом рендере
  const [tasks, setTasks] = useState(loadTasks)

  // Сохранение: после каждого изменения списка записываем его в localStorage
  useEffect(() => {
    saveTasks(tasks)
  }, [tasks])

  // Колбэки обёрнуты в useCallback и меняют состояние через функцию prev => …,
  // поэтому не зависят от tasks и остаются одними и теми же между рендерами.
  const addTask = useCallback((text, completed) => {
    setTasks((prev) => [...prev, createTask(text, completed)])
    return true
  }, [])

  const toggleTask = useCallback((id) => {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)))
  }, [])

  const deleteTask = useCallback((id) => {
    setTasks((prev) => prev.filter((task) => task.id !== id))
  }, [])

  const editTask = useCallback((id, text) => {
    setTasks((prev) => prev.map((task) => (task.id === id ? { ...task, text } : task)))
  }, [])

  const importTasks = useCallback((incoming) => {
    setTasks((prev) => {
      const known = new Set(prev.map((task) => task.sourceId ?? task.id))
      const fresh = incoming.filter((task) => !known.has(task.sourceId ?? task.id))
      return fresh.length > 0 ? [...prev, ...fresh] : prev
    })
  }, [])

  return { tasks, addTask, toggleTask, deleteTask, editTask, importTasks }
}
