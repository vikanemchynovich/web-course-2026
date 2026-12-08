import { describe, expect, it } from 'vitest'
import { DEFAULT_SORT_ID, SORTS, applySort, findSort } from './sorts.js'
import { DAY, NOW, makeTask } from '../test/fixtures.js'

const ids = (tasks) => tasks.map((task) => task.id)
const texts = (tasks) => tasks.map((task) => task.text)
const withTexts = (...list) => list.map((text, index) => makeTask(String(index), { text }))

const BY_DATE = [
  makeTask('middle', { createdAt: NOW - DAY }),
  makeTask('newest', { createdAt: NOW }),
  makeTask('oldest', { createdAt: NOW - 5 * DAY }),
]

describe('applySort — по дате', () => {
  it('«Сначала новые»: от самой свежей к самой старой', () => {
    expect(ids(applySort(BY_DATE, 'newest'))).toEqual(['newest', 'middle', 'oldest'])
  })

  it('«Сначала старые»: наоборот', () => {
    expect(ids(applySort(BY_DATE, 'oldest'))).toEqual(['oldest', 'middle', 'newest'])
  })
})

describe('applySort — по алфавиту', () => {
  it('А → Я без учёта регистра, «ё» стоит рядом с «е», а не в конце алфавита', () => {
    const tasks = withTexts('Яблоко', 'ёлка', 'арбуз', 'Дом', 'жук')
    expect(texts(applySort(tasks, 'az'))).toEqual(['арбуз', 'Дом', 'ёлка', 'жук', 'Яблоко'])
  })

  it('числа внутри текста сравниваются как числа: «Задача 2» раньше «Задача 10»', () => {
    const tasks = withTexts('Задача 10', 'Задача 2', 'Задача 1')
    expect(texts(applySort(tasks, 'az'))).toEqual(['Задача 1', 'Задача 2', 'Задача 10'])
  })

  it('Я → А — обратный порядок', () => {
    const tasks = withTexts('банан', 'Яблоко', 'арбуз')
    expect(texts(applySort(tasks, 'za'))).toEqual(['Яблоко', 'банан', 'арбуз'])
  })
})

describe('applySort — краевые случаи', () => {
  it('пустой список и список из одной задачи сортируются без ошибок', () => {
    expect(applySort([], 'az')).toEqual([])
    expect(ids(applySort([makeTask('only')], 'newest'))).toEqual(['only'])
  })

  it('исходный массив не меняется: сортируется копия', () => {
    const tasks = Object.freeze([...BY_DATE]) // .sort() на замороженном массиве выбросил бы ошибку
    const sorted = applySort(tasks, 'oldest')
    expect(sorted).not.toBe(tasks)
    expect(ids(tasks)).toEqual(['middle', 'newest', 'oldest'])
  })

  it('неизвестный id сортировки → сортировка по умолчанию «Сначала новые»', () => {
    expect(findSort('random').id).toBe(DEFAULT_SORT_ID)
    expect(ids(applySort(BY_DATE, 'random'))).toEqual(['newest', 'middle', 'oldest'])
  })
})

describe('serverParams — та же сортировка для json-server', () => {
  it('у каждой сортировки свой параметр _sort, минус означает «по убыванию»', () => {
    expect(SORTS.map((sort) => [sort.id, sort.serverParams._sort])).toEqual([
      ['newest', '-createdAt'],
      ['oldest', 'createdAt'],
      ['az', 'text'],
      ['za', '-text'],
    ])
  })
})
