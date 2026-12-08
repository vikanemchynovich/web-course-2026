import { useEffect, useMemo, useState } from 'react'
import StorageSwitch from './components/StorageSwitch.jsx'
import ServerStatus from './components/ServerStatus.jsx'
import TodoForm from './components/TodoForm.jsx'
import Stats from './components/Stats.jsx'
import Filters from './components/Filters.jsx'
import SortSelect from './components/SortSelect.jsx'
import TodoList from './components/TodoList.jsx'
import ExampleLoader from './components/ExampleLoader.jsx'
import { FILTERS, DEFAULT_FILTER_ID, applyFilter, findFilter } from './config/filters.js'
import { SORTS, DEFAULT_SORT_ID, applySort } from './config/sorts.js'
import { countTasks } from './utils/tasks.js'
import { loadStorageMode, saveStorageMode } from './utils/storage.js'
import { useLocalTasks } from './hooks/useLocalTasks.js'
import { useServerTasks } from './hooks/useServerTasks.js'

/**
 * Корневой компонент. Здесь живёт всё общее состояние: задачи, выбранный фильтр, сортировка
 * и место хранения. Задачи — в двух пользовательских хуках (useLocalTasks, useServerTasks):
 * они вызываются здесь, поэтому их состояние — это состояние App.
 * Дочерним компонентам данные уходят через props, а изменения возвращаются через функции-колбэки.
 */
export default function App() {
  const [storageMode, setStorageMode] = useState(loadStorageMode)
  const [filterId, setFilterId] = useState(DEFAULT_FILTER_ID)
  const [sortId, setSortId] = useState(DEFAULT_SORT_ID)
  const isServer = storageMode === 'server'

  // Запоминаем выбранное хранилище до следующего открытия страницы
  useEffect(() => {
    saveStorageMode(storageMode)
  }, [storageMode])

  // Хуки вызываются всегда (так требуют правила хуков); серверный ничего не запрашивает, пока режим выключен
  const local = useLocalTasks()
  const server = useServerTasks({ enabled: isServer, filterId, sortId })

  // Функции для дочерних компонентов — из того хранилища, что сейчас выбрано.
  // В каждом хуке они обёрнуты в useCallback, поэтому стабильны между рендерами.
  const { addTask, toggleTask, deleteTask, editTask, importTasks } = isServer ? server : local

  // В браузере фильтруем и сортируем сами; с сервера список приходит уже готовым
  const visibleTasks = useMemo(
    () => (isServer ? server.visibleTasks : applySort(applyFilter(local.tasks, filterId), sortId)),
    [isServer, server.visibleTasks, local.tasks, filterId, sortId],
  )

  const { total, active, completed } = useMemo(
    () => countTasks(isServer ? server.allTasks : local.tasks),
    [isServer, server.allTasks, local.tasks],
  )

  let emptyText = total === 0 ? FILTERS[0].emptyText : findFilter(filterId).emptyText
  if (isServer && server.status === 'loading' && visibleTasks.length === 0) emptyText = 'Загружаю задачи с сервера…'
  if (isServer && server.status === 'error' && total === 0) emptyText = 'Задачи на сервере недоступны.'

  return (
    <main className="app">
      <h1 className="app__title">Список задач</h1>

      <StorageSwitch mode={storageMode} onChange={setStorageMode} />
      {isServer && <ServerStatus status={server.status} error={server.error} onRetry={server.reload} />}

      <TodoForm onAdd={addTask} />

      <Stats total={total} active={active} completed={completed} />

      <div className="toolbar">
        <Filters filters={FILTERS} activeId={filterId} onChange={setFilterId} />
        <SortSelect sorts={SORTS} value={sortId} onChange={setSortId} />
      </div>

      <TodoList
        tasks={visibleTasks}
        emptyText={emptyText}
        onToggle={toggleTask}
        onDelete={deleteTask}
        onEdit={editTask}
      />

      <ExampleLoader onImport={importTasks} />
    </main>
  )
}
