import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { DAY, NOW } from './test/fixtures.js'

/**
 * Интеграционные тесты: всё приложение целиком в режиме «В браузере» (localStorage), как его видит пользователь.
 * Проверяют, что App правильно связывает компоненты и хук useLocalTasks:
 * форма → список → счётчики → фильтры → сортировка → сохранение в localStorage.
 *
 * Режим «На сервере» здесь не включается: он ходит в сеть к json-server (см. README, «Сколько покрыто»).
 */

let clock

beforeEach(() => {
  // Подменяем только часы (Date), таймеры остаются настоящими — user-event работает как обычно.
  // Каждая новая задача создаётся на минуту позже предыдущей, поэтому порядок «Сначала новые» однозначный
  vi.useFakeTimers({ toFake: ['Date'] })
  clock = NOW
  vi.setSystemTime(clock)
})

afterEach(() => {
  vi.useRealTimers()
})

function setup() {
  const user = userEvent.setup()
  const view = render(<App />)
  const input = () => screen.getByRole('textbox', { name: 'Текст новой задачи' })
  return {
    user,
    view,
    /** Добавить задачу через форму, как это делает пользователь */
    add: async (text, { completed = false } = {}) => {
      clock += 60_000
      vi.setSystemTime(clock)
      if (completed) await user.click(screen.getByRole('radio', { name: 'Уже выполненная' }))
      await user.type(input(), `${text}{Enter}`)
      if (completed) await user.click(screen.getByRole('radio', { name: 'Невыполненная' }))
    },
    /** Тексты задач в списке сверху вниз */
    visibleTexts: () => screen.queryAllByRole('listitem').map((item) => item.querySelector('.task__text').textContent),
    counter: () => screen.getByText(/Осталось:/).textContent,
  }
}

const savedTasks = () => JSON.parse(localStorage.getItem('todo-react:tasks') ?? '[]')

describe('App — приложение целиком (режим «В браузере»)', () => {
  it('сначала задач нет: подсказка, нулевые счётчики, выбран режим «В браузере»', () => {
    const { counter } = setup()
    expect(screen.getByRole('heading', { name: 'Список задач' })).toBeInTheDocument()
    expect(screen.getByText('Задач пока нет. Добавьте первую в поле выше.')).toBeInTheDocument()
    expect(counter()).toBe('Осталось: 0, Выполнено: 0')
    expect(screen.getByRole('button', { name: 'В браузере' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('добавленные задачи появляются в списке (новые сверху), счётчики обновляются', async () => {
    const { add, visibleTexts, counter } = setup()
    await add('Купить хлеб')
    await add('  Позвонить маме  ') // пробелы по краям обрезаются
    await add('Оплатить интернет', { completed: true })

    expect(visibleTexts()).toEqual(['Оплатить интернет', 'Позвонить маме', 'Купить хлеб'])
    expect(counter()).toBe('Осталось: 2, Выполнено: 1')
    expect(screen.getByText('Всего: 3')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '33')
  })

  it('задачи сохраняются в localStorage и восстанавливаются после перезагрузки страницы', async () => {
    const { user, add, view } = setup()
    await add('Купить хлеб')
    await add('Позвонить маме')
    await user.click(screen.getAllByRole('checkbox')[0]) // отметили «Позвонить маме» (она сверху)

    expect(savedTasks().map((task) => [task.text, task.completed])).toEqual([
      ['Купить хлеб', false],
      ['Позвонить маме', true],
    ])

    view.unmount() // «закрыли вкладку»…
    const reopened = setup() // …и открыли снова
    expect(reopened.visibleTexts()).toEqual(['Позвонить маме', 'Купить хлеб'])
    expect(reopened.counter()).toBe('Осталось: 1, Выполнено: 1')
  })

  it('отметка меняет счётчики и класс именно этой задачи', async () => {
    const { user, add, counter } = setup()
    await add('Купить хлеб')
    await add('Позвонить маме')
    const [top, bottom] = screen.getAllByRole('checkbox') // сверху «Позвонить маме», снизу «Купить хлеб»

    await user.click(bottom)
    expect(counter()).toBe('Осталось: 1, Выполнено: 1')
    const [topItem, bottomItem] = screen.getAllByRole('listitem')
    expect(bottomItem).toHaveClass('completed')
    expect(topItem).not.toHaveClass('completed') // соседняя задача не задета
    expect(top).not.toBeChecked()

    await user.click(bottom) // снять отметку
    expect(counter()).toBe('Осталось: 2, Выполнено: 0')
  })

  it('фильтры показывают нужные задачи, а счётчики считают все задачи, не только видимые', async () => {
    const { user, add, visibleTexts, counter } = setup()
    await add('Невыполненная задача')
    await add('Готовая задача', { completed: true })

    await user.click(screen.getByRole('button', { name: 'Активные' }))
    expect(visibleTexts()).toEqual(['Невыполненная задача'])
    expect(counter()).toBe('Осталось: 1, Выполнено: 1')
    expect(screen.getByText('Всего: 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Завершённые' }))
    expect(visibleTexts()).toEqual(['Готовая задача'])

    // удалили единственную выполненную — у фильтра своя подсказка, а не общая «Задач пока нет»
    await user.click(screen.getByRole('button', { name: 'Удалить задачу «Готовая задача»' }))
    expect(screen.getByText('Выполненных задач пока нет.')).toBeInTheDocument()
  })

  it('фильтр «Висят неделю» — только невыполненные старше 7 дней, «Сегодня» — только сегодняшние', async () => {
    const { user, add, visibleTexts } = setup()
    clock = NOW - 10 * DAY // «вернулись в прошлое» на 10 дней
    await add('Старая задача')
    await add('Старая, но сделанная', { completed: true })
    clock = NOW
    await add('Новая задача')

    await user.click(screen.getByRole('button', { name: 'Висят неделю' }))
    expect(visibleTexts()).toEqual(['Старая задача'])

    await user.click(screen.getByRole('button', { name: 'Сегодня' }))
    expect(visibleTexts()).toEqual(['Новая задача'])
  })

  it('сортировка меняет порядок и работает вместе с фильтром', async () => {
    const { user, add, visibleTexts } = setup()
    await add('Банан')
    await add('арбуз')
    await add('Вишня', { completed: true })
    const sort = screen.getByRole('combobox', { name: 'Сортировка' })

    expect(visibleTexts()).toEqual(['Вишня', 'арбуз', 'Банан']) // по умолчанию — сначала новые

    await user.selectOptions(sort, 'По алфавиту: А → Я')
    expect(visibleTexts()).toEqual(['арбуз', 'Банан', 'Вишня'])

    await user.selectOptions(sort, 'Сначала старые')
    expect(visibleTexts()).toEqual(['Банан', 'арбуз', 'Вишня'])

    await user.click(screen.getByRole('button', { name: 'Активные' }))
    await user.selectOptions(sort, 'По алфавиту: Я → А')
    expect(visibleTexts()).toEqual(['Банан', 'арбуз'])
  })

  it('правка меняет текст только у этой задачи', async () => {
    const { user, add, visibleTexts } = setup()
    await add('Купить хлеб')
    await add('Позвонить маме')
    await user.click(screen.getByRole('button', { name: 'Изменить задачу «Купить хлеб»' }))
    const field = screen.getByRole('textbox', { name: 'Новый текст задачи' })
    await user.clear(field)
    await user.type(field, 'Купить хлеб и молоко{Enter}')
    expect(visibleTexts()).toEqual(['Позвонить маме', 'Купить хлеб и молоко'])
  })

  it('удаление убирает именно ту задачу, на которой нажали «Удалить», и из localStorage тоже', async () => {
    const { user, add, visibleTexts, counter } = setup()
    await add('Первая')
    await add('Вторая')
    await add('Третья')
    await user.click(screen.getByRole('button', { name: 'Удалить задачу «Вторая»' }))
    expect(visibleTexts()).toEqual(['Третья', 'Первая'])
    expect(counter()).toBe('Осталось: 2, Выполнено: 0')
    expect(savedTasks().map((task) => task.text)).toEqual(['Первая', 'Третья'])
  })
})
