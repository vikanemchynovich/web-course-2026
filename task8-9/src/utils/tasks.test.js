import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_TASK_LENGTH,
  countTasks,
  createTask,
  isTask,
  reuseUnchanged,
  toServerTask,
  validateTaskText,
} from './tasks.js'
import { NOW, makeTask } from '../test/fixtures.js'

describe('validateTaskText — проверка текста новой задачи', () => {
  it('обычный текст проходит: ошибки нет', () => {
    expect(validateTaskText('Купить хлеб')).toBe('')
  })

  it('пустая строка и строка из одних пробелов — ошибка', () => {
    const message = 'Введите текст задачи: пустую задачу добавить нельзя.'
    expect(validateTaskText('')).toBe(message)
    expect(validateTaskText('   \t  ')).toBe(message)
  })

  it(`ровно ${MAX_TASK_LENGTH} символов — можно, на один больше — нельзя`, () => {
    expect(validateTaskText('я'.repeat(MAX_TASK_LENGTH))).toBe('')
    expect(validateTaskText('я'.repeat(MAX_TASK_LENGTH + 1))).toBe(`Не длиннее ${MAX_TASK_LENGTH} символов.`)
  })

  it('пробелы по краям в длину не считаются', () => {
    expect(validateTaskText(`   ${'я'.repeat(MAX_TASK_LENGTH)}   `)).toBe('')
  })
})

describe('createTask — новая задача', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('обрезает пробелы, по умолчанию задача невыполненная, время — текущее', () => {
    const task = createTask('  Позвонить маме  ')
    expect(task).toMatchObject({ text: 'Позвонить маме', completed: false, createdAt: NOW })
    expect(typeof task.id).toBe('string')
  })

  it('можно сразу создать выполненную задачу', () => {
    expect(createTask('Сделано', true).completed).toBe(true)
  })

  it('id не повторяются даже при создании подряд в одну и ту же миллисекунду', () => {
    const created = Array.from({ length: 200 }, () => createTask('x').id)
    expect(new Set(created).size).toBe(200)
  })
})

describe('countTasks — счётчики для Stats', () => {
  it('считает всего, активные и выполненные', () => {
    const tasks = [makeTask('1'), makeTask('2', { completed: true }), makeTask('3')]
    expect(countTasks(tasks)).toEqual({ total: 3, active: 2, completed: 1 })
  })

  it('пустой список — все нули', () => {
    expect(countTasks([])).toEqual({ total: 0, active: 0, completed: 0 })
  })

  it('все задачи выполнены — активных нет', () => {
    const tasks = [makeTask('1', { completed: true }), makeTask('2', { completed: true })]
    expect(countTasks(tasks)).toEqual({ total: 2, active: 0, completed: 2 })
  })
})

describe('isTask — защита от испорченных данных (localStorage, ответ сервера)', () => {
  it('настоящая задача проходит проверку', () => {
    expect(isTask(makeTask('1'))).toBe(true)
  })

  it.each([
    ['null', null],
    ['строка', 'задача'],
    ['массив', []],
    ['нет id', { text: 'a', completed: false, createdAt: 1 }],
    ['id — число', { id: 1, text: 'a', completed: false, createdAt: 1 }],
    ['completed — строка "true"', { id: '1', text: 'a', completed: 'true', createdAt: 1 }],
    ['createdAt — строка с датой', { id: '1', text: 'a', completed: false, createdAt: '2026-12-08' }],
  ])('отклоняет некорректное значение: %s', (_name, value) => {
    expect(isTask(value)).toBe(false)
  })
})

describe('toServerTask — задача для отправки на json-server', () => {
  it('убирает id: его назначает сервер', () => {
    expect(toServerTask(makeTask('local-id', { text: 'Купить хлеб' }))).toEqual({
      text: 'Купить хлеб',
      completed: false,
      createdAt: NOW,
    })
  })

  it('сохраняет sourceId у задач, загруженных из примеров', () => {
    expect(toServerTask(makeTask('1', { sourceId: 'jp-5' }))).toHaveProperty('sourceId', 'jp-5')
  })
})

describe('reuseUnchanged — не пересоздавать неизменившиеся задачи', () => {
  it('ничего не изменилось → возвращается прежний массив (тот же объект)', () => {
    const prev = [makeTask('1'), makeTask('2')]
    const fromServer = prev.map((task) => ({ ...task })) // новые объекты с теми же данными
    expect(reuseUnchanged(prev, fromServer)).toBe(prev)
  })

  it('изменилась одна задача → новая только она, остальные — прежние объекты', () => {
    const prev = [makeTask('1'), makeTask('2')]
    const fromServer = [{ ...prev[0] }, { ...prev[1], completed: true }]
    const result = reuseUnchanged(prev, fromServer)
    expect(result).not.toBe(prev)
    expect(result[0]).toBe(prev[0])
    expect(result[1]).toBe(fromServer[1])
  })

  it('задачу удалили на сервере → её нет и в результате', () => {
    const prev = [makeTask('1'), makeTask('2')]
    expect(reuseUnchanged(prev, [{ ...prev[1] }])).toEqual([prev[1]])
  })
})
