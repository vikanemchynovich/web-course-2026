import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadStorageMode, loadTasks, saveStorageMode, saveTasks } from './storage.js'
import { makeTask } from '../test/fixtures.js'

const TASKS_KEY = 'todo-react:tasks'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('loadTasks / saveTasks — задачи в localStorage', () => {
  it('сохранённые задачи читаются обратно без изменений', () => {
    const tasks = [makeTask('1', { text: 'Купить хлеб' }), makeTask('2', { completed: true })]
    saveTasks(tasks)
    expect(loadTasks()).toEqual(tasks)
  })

  it('в хранилище пусто → пустой список', () => {
    expect(loadTasks()).toEqual([])
  })

  it('испорченный JSON → пустой список, а не падение приложения', () => {
    localStorage.setItem(TASKS_KEY, '{не json')
    expect(loadTasks()).toEqual([])
  })

  it('вместо массива объект → пустой список', () => {
    localStorage.setItem(TASKS_KEY, JSON.stringify({ id: '1' }))
    expect(loadTasks()).toEqual([])
  })

  it('из смешанного массива остаются только настоящие задачи', () => {
    const good = makeTask('ok')
    localStorage.setItem(TASKS_KEY, JSON.stringify([good, null, { id: 5 }, 'текст']))
    expect(loadTasks()).toEqual([good])
  })

  it('localStorage недоступен (приватный режим) → пустой список, сохранение молча пропускается', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(loadTasks()).toEqual([])
    expect(() => saveTasks([makeTask('1')])).not.toThrow()
  })
})

describe('loadStorageMode / saveStorageMode — где хранить задачи', () => {
  it('по умолчанию — в браузере', () => {
    expect(loadStorageMode()).toBe('local')
  })

  it('сохранённый режим «На сервере» читается обратно', () => {
    saveStorageMode('server')
    expect(loadStorageMode()).toBe('server')
  })

  it('мусор в хранилище → режим по умолчанию', () => {
    localStorage.setItem('todo-react:storage-mode', 'cloud')
    expect(loadStorageMode()).toBe('local')
  })
})
