import { useCallback, useEffect, useRef, useState } from 'react'
import { createTodo, deleteTodo, fetchTodos, updateTodo } from '../api/todosServer.js'
import { findFilter } from '../config/filters.js'
import { findSort } from '../config/sorts.js'
import { createTask, isTask, reuseUnchanged, toServerTask } from '../utils/tasks.js'

/**
 * Задачи, которые хранятся на json-server (db.json). Фильтрация и сортировка — на сервере.
 *
 * Как и useLocalTasks, хук вызывается внутри App: его состояние — это состояние App.
 *
 * @param {Object} options
 * @param {boolean} options.enabled   Включён ли режим «На сервере» (иначе хук не делает запросов)
 * @param {string} options.filterId   Выбранный фильтр — превращается в параметры запроса
 * @param {string} options.sortId     Выбранная сортировка — превращается в параметр _sort
 */
export function useServerTasks({ enabled, filterId, sortId }) {
  const [visibleTasks, setVisibleTasks] = useState([]) // уже отфильтрованы и отсортированы сервером
  const [allTasks, setAllTasks] = useState([]) // все задачи: для счётчиков и проверки повторов при загрузке примеров
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'ready' | 'error'
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0) // +1 — «перечитать список с сервера»

  // Актуальный список для колбэков: так им не нужно зависеть от allTasks, и они остаются стабильными
  const allTasksRef = useRef(allTasks)
  useEffect(() => {
    allTasksRef.current = allTasks
  }, [allTasks])

  // Загрузка с сервера внутри useEffect: эффект синхронизирует список на экране с db.json
  // для текущих фильтра и сортировки. Срабатывает при включении режима, смене фильтра или сортировки
  // и после каждого изменения данных (refreshKey).
  useEffect(() => {
    if (!enabled) return undefined

    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      try {
        const params = { ...findFilter(filterId).serverParams(), ...findSort(sortId).serverParams }
        const [list, all] = await Promise.all([
          fetchTodos(params, controller.signal),
          fetchTodos({}, controller.signal),
        ])
        setVisibleTasks((prev) => reuseUnchanged(prev, list.filter(isTask)))
        setAllTasks((prev) => reuseUnchanged(prev, all.filter(isTask)))
        setError('')
        setStatus('ready')
      } catch (loadError) {
        if (loadError.name === 'AbortError') return // запрос отменён — ответ уже не нужен
        setError(loadError.message)
        setStatus('error')
      }
    }

    load()

    // Очистка: если фильтр сменили раньше, чем пришёл ответ, старый запрос отменяется
    // и не перезапишет список ответом для прежнего фильтра
    return () => controller.abort()
  }, [enabled, filterId, sortId, refreshKey])

  const reload = useCallback(() => setRefreshKey((key) => key + 1), [])

  const showError = useCallback((mutationError) => {
    setError(mutationError.message)
    setStatus('error')
  }, [])

  /** Сразу меняем задачу на экране, не дожидаясь ответа сервера (потом список всё равно перечитается) */
  const patchOnScreen = useCallback((id, changes) => {
    const apply = (prev) => prev.map((task) => (task.id === id ? { ...task, ...changes } : task))
    setVisibleTasks(apply)
    setAllTasks(apply)
  }, [])

  const addTask = useCallback(
    async (text, completed) => {
      try {
        await createTodo(toServerTask(createTask(text, completed)))
        return true
      } catch (mutationError) {
        showError(mutationError)
        return false
      } finally {
        reload()
      }
    },
    [reload, showError],
  )

  const toggleTask = useCallback(
    async (id) => {
      const task = allTasksRef.current.find((item) => item.id === id)
      if (!task) return
      const changes = { completed: !task.completed }
      patchOnScreen(id, changes)
      try {
        await updateTodo(id, changes)
      } catch (mutationError) {
        showError(mutationError)
      } finally {
        reload()
      }
    },
    [patchOnScreen, reload, showError],
  )

  const editTask = useCallback(
    async (id, text) => {
      patchOnScreen(id, { text })
      try {
        await updateTodo(id, { text })
      } catch (mutationError) {
        showError(mutationError)
      } finally {
        reload()
      }
    },
    [patchOnScreen, reload, showError],
  )

  const deleteTask = useCallback(
    async (id) => {
      const remove = (prev) => prev.filter((task) => task.id !== id)
      setVisibleTasks(remove)
      setAllTasks(remove)
      try {
        await deleteTodo(id)
      } catch (mutationError) {
        if (mutationError.status !== 404) showError(mutationError) // 404 — задачу уже удалили, это не ошибка
      } finally {
        reload()
      }
    },
    [reload, showError],
  )

  const importTasks = useCallback(
    async (incoming) => {
      const known = new Set(allTasksRef.current.map((task) => task.sourceId).filter(Boolean))
      const fresh = incoming.filter((task) => !known.has(task.sourceId))
      try {
        // По одной, чтобы на сервере сохранился порядок
        for (const task of fresh) {
          await createTodo(toServerTask(task))
        }
      } catch (mutationError) {
        showError(mutationError)
      } finally {
        reload()
      }
    },
    [reload, showError],
  )

  return { visibleTasks, allTasks, status, error, reload, addTask, toggleTask, deleteTask, editTask, importTasks }
}
