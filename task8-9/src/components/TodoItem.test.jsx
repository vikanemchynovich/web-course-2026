import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TodoItem from './TodoItem.jsx'
import { makeTask } from '../test/fixtures.js'

/** TodoItem — это <li>, поэтому рисуем его внутри <ul>, как в настоящем списке */
function setup(taskOverrides = {}) {
  const task = makeTask('task-42', { text: 'Купить хлеб', ...taskOverrides })
  const handlers = { onToggle: vi.fn(), onDelete: vi.fn(), onEdit: vi.fn() }
  const user = userEvent.setup()
  render(
    <ul>
      <TodoItem task={task} {...handlers} />
    </ul>,
  )
  return { user, task, ...handlers }
}

describe('TodoItem', () => {
  it('показывает текст задачи и флажок в нужном состоянии', () => {
    setup({ completed: true })
    expect(screen.getByText('Купить хлеб')).toBeInTheDocument()
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(screen.getByRole('listitem')).toHaveClass('completed')
  })

  it('клик «Удалить» вызывает onDelete с id именно этой задачи', async () => {
    const { user, onDelete, onToggle, onEdit } = setup()
    await user.click(screen.getByRole('button', { name: 'Удалить задачу «Купить хлеб»' }))

    expect(onDelete).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledWith('task-42')
    // и ничего лишнего
    expect(onToggle).not.toHaveBeenCalled()
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('клик по флажку вызывает onToggle с id задачи', async () => {
    const { user, onToggle } = setup()
    await user.click(screen.getByRole('checkbox'))
    expect(onToggle).toHaveBeenCalledWith('task-42')
  })

  it('редактирование: новый текст + Enter → onEdit(id, новый текст без пробелов по краям)', async () => {
    const { user, onEdit } = setup()
    await user.click(screen.getByRole('button', { name: 'Изменить задачу «Купить хлеб»' }))

    const field = screen.getByRole('textbox', { name: 'Новый текст задачи' })
    expect(field).toHaveValue('Купить хлеб')
    expect(field).toHaveFocus()

    await user.clear(field)
    await user.type(field, '  Купить хлеб и молоко  {Enter}')
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onEdit).toHaveBeenCalledWith('task-42', 'Купить хлеб и молоко')
  })

  it('кнопка «Готово» тоже сохраняет правку', async () => {
    const { user, onEdit } = setup()
    await user.click(screen.getByRole('button', { name: /Изменить задачу/ }))
    await user.type(screen.getByRole('textbox', { name: 'Новый текст задачи' }), '!')
    await user.click(screen.getByRole('button', { name: 'Готово' }))
    expect(onEdit).toHaveBeenCalledWith('task-42', 'Купить хлеб!')
  })

  it('уход из поля (клик в другое место / Tab) сохраняет правку', async () => {
    const { user, onEdit } = setup()
    await user.click(screen.getByRole('button', { name: /Изменить задачу/ }))
    await user.type(screen.getByRole('textbox', { name: 'Новый текст задачи' }), ' к ужину')
    await user.tab() // фокус уходит на кнопку «Готово» — поле теряет фокус (blur)
    expect(onEdit).toHaveBeenCalledWith('task-42', 'Купить хлеб к ужину')
  })

  it('Escape отменяет правку: onEdit не вызывается, остаётся прежний текст', async () => {
    const { user, onEdit } = setup()
    await user.click(screen.getByRole('button', { name: /Изменить задачу/ }))
    await user.type(screen.getByRole('textbox', { name: 'Новый текст задачи' }), ' что-то ещё{Escape}')

    expect(onEdit).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Купить хлеб')).toBeInTheDocument()
  })

  it('пустой или тот же самый текст не сохраняется', async () => {
    const { user, onEdit } = setup()
    const edit = () => user.click(screen.getByRole('button', { name: /Изменить задачу/ }))
    const field = () => screen.getByRole('textbox', { name: 'Новый текст задачи' })

    await edit()
    await user.clear(field())
    await user.type(field(), '{Enter}') // стёрли всё
    await edit()
    await user.type(field(), '{Enter}') // ничего не поменяли

    expect(onEdit).not.toHaveBeenCalled()
  })
})
