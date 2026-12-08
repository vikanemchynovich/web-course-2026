import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_FILTER_ID, FILTERS, applyFilter, findFilter } from './filters.js'
import { DAY, HOUR, NOW, makeTask } from '../test/fixtures.js'

// Фильтры «Сегодня» и «Висят неделю» зависят от текущего времени,
// поэтому «замораживаем» часы: Date.now() во всех тестах = NOW (8 декабря 2026, 15:00)
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
})

const ids = (tasks) => tasks.map((task) => task.id)
const midnight = new Date(2026, 11, 8).getTime()

// a, b — созданы сегодня; c, d — 10 дней назад; e — 3 дня назад
const TASKS = [
  makeTask('a', { completed: false, createdAt: NOW - HOUR }),
  makeTask('b', { completed: true, createdAt: NOW - 2 * HOUR }),
  makeTask('c', { completed: false, createdAt: NOW - 10 * DAY }),
  makeTask('d', { completed: true, createdAt: NOW - 10 * DAY }),
  makeTask('e', { completed: false, createdAt: NOW - 3 * DAY }),
]

describe('applyFilter — обычные случаи', () => {
  it('«Все» возвращает все задачи в прежнем порядке', () => {
    expect(ids(applyFilter(TASKS, 'all'))).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('«Активные» оставляет только невыполненные', () => {
    expect(ids(applyFilter(TASKS, 'active'))).toEqual(['a', 'c', 'e'])
  })

  it('«Завершённые» оставляет только выполненные', () => {
    expect(ids(applyFilter(TASKS, 'completed'))).toEqual(['b', 'd'])
  })

  it('«Сегодня» оставляет задачи, созданные с полуночи', () => {
    expect(ids(applyFilter(TASKS, 'today'))).toEqual(['a', 'b'])
  })

  it('«Висят неделю» — невыполненные и старше 7 дней (выполненные старые не попадают)', () => {
    expect(ids(applyFilter(TASKS, 'stale'))).toEqual(['c'])
  })
})

describe('applyFilter — краевые случаи', () => {
  it('«Сегодня»: задача ровно в полночь попадает, за секунду до полуночи — нет', () => {
    const tasks = [makeTask('midnight', { createdAt: midnight }), makeTask('yesterday', { createdAt: midnight - 1000 })]
    expect(ids(applyFilter(tasks, 'today'))).toEqual(['midnight'])
  })

  it('«Висят неделю»: ровно 7 дней — ещё не «висит», 7 дней и 1 мс — уже да', () => {
    const tasks = [
      makeTask('exactly7', { createdAt: NOW - 7 * DAY }),
      makeTask('over7', { createdAt: NOW - 7 * DAY - 1 }),
    ]
    expect(ids(applyFilter(tasks, 'stale'))).toEqual(['over7'])
  })

  it('не меняет исходный массив и возвращает новый', () => {
    const tasks = Object.freeze([...TASKS]) // замороженный массив: попытка изменить его выбросит ошибку
    const result = applyFilter(tasks, 'active')
    expect(result).not.toBe(tasks)
    expect(ids(tasks)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('applyFilter — нет совпадений', () => {
  it('«Активные», когда все задачи выполнены, — пустой список', () => {
    const allDone = [makeTask('x', { completed: true }), makeTask('y', { completed: true })]
    expect(applyFilter(allDone, 'active')).toEqual([])
  })

  it('пустой список задач остаётся пустым при любом фильтре', () => {
    for (const filter of FILTERS) {
      expect(applyFilter([], filter.id)).toEqual([])
    }
  })
})

describe('applyFilter / findFilter — некорректный id фильтра', () => {
  it('неизвестный id → фильтр по умолчанию «Все», а не ошибка и не пустой список', () => {
    expect(findFilter('no-such-filter').id).toBe(DEFAULT_FILTER_ID)
    expect(ids(applyFilter(TASKS, 'no-such-filter'))).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('undefined и пустая строка тоже дают «Все»', () => {
    expect(findFilter(undefined).id).toBe('all')
    expect(findFilter('').id).toBe('all')
  })
})

describe('serverParams — тот же фильтр для json-server', () => {
  it('«Все» → без параметров (сервер вернёт всё)', () => {
    expect(findFilter('all').serverParams()).toEqual({})
  })

  it('«Активные» → completed=false, «Завершённые» → completed=true', () => {
    expect(findFilter('active').serverParams()).toEqual({ completed: false })
    expect(findFilter('completed').serverParams()).toEqual({ completed: true })
  })

  it('«Висят неделю» → невыполненные, созданные раньше чем 7 дней назад', () => {
    expect(findFilter('stale').serverParams()).toEqual({ completed: false, 'createdAt:lt': NOW - 7 * DAY })
  })

  it('«Сегодня» → созданные начиная с полуночи', () => {
    expect(findFilter('today').serverParams()).toEqual({ 'createdAt:gte': midnight })
  })
})
