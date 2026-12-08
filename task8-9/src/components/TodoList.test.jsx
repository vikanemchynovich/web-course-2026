import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TodoList from './TodoList.jsx'
import { makeTask } from '../test/fixtures.js'

const handlers = () => ({ onToggle: vi.fn(), onDelete: vi.fn(), onEdit: vi.fn() })

describe('TodoList', () => {
  it('пустой список → показывает переданный текст-подсказку', () => {
    render(<TodoList tasks={[]} emptyText="Задач пока нет." {...handlers()} />)
    expect(screen.getByText('Задач пока нет.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('рисует задачи в том порядке, в котором они пришли (порядок задаёт сортировка в App)', () => {
    const tasks = [makeTask('1', { text: 'Первая' }), makeTask('2', { text: 'Вторая' }), makeTask('3', { text: 'Третья' })]
    render(<TodoList tasks={tasks} emptyText="" {...handlers()} />)
    const items = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(items.map((text) => text.replace('Удалить', '').trim())).toEqual(['Первая', 'Вторая', 'Третья'])
  })

  it('передаёт обработчики в каждую задачу: удаление второй задачи → onDelete с её id', async () => {
    const props = handlers()
    const tasks = [makeTask('a', { text: 'Первая' }), makeTask('b', { text: 'Вторая' })]
    render(<TodoList tasks={tasks} emptyText="" {...props} />)

    const second = screen.getAllByRole('listitem')[1]
    await userEvent.click(within(second).getByRole('button', { name: /Удалить/ }))
    expect(props.onDelete).toHaveBeenCalledWith('b')
  })
})
