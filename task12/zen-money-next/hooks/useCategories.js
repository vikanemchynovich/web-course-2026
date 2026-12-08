import { useCallback, useEffect, useState } from 'react'
import { describeError, getCategories } from '@/lib/api'

/** Тот же порядок, что у сервера: ORDER BY type, name */
function byTypeAndName(a, b) {
  if (a.type !== b.type) return a.type < b.type ? -1 : 1
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
}

/**
 * Категории с сервера (GET /api/categories).
 * status: 'loading' | 'ready' | 'error'; reload() — повторить после ошибки;
 * addCategory(category) — добавить созданную категорию в список без лишнего запроса.
 */
export function useCategories() {
  const [state, setState] = useState({ status: 'loading', categories: [], error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const categories = await getCategories(controller.signal)
        setState({ status: 'ready', categories, error: null })
      } catch (error) {
        if (error.name === 'AbortError') return // компонент ушёл со страницы или запрос повторили
        setState({ status: 'error', categories: [], error: describeError(error) })
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])

  const reload = useCallback(() => {
    setState((current) => ({ ...current, status: 'loading', error: null }))
    setAttempt((value) => value + 1)
  }, [])

  const addCategory = useCallback((category) => {
    setState((current) => ({ ...current, categories: [...current.categories, category].sort(byTypeAndName) }))
  }, [])

  return { ...state, reload, addCategory }
}
