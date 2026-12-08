import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TodoForm from './TodoForm.jsx'

/** Отрисовать форму с заглушкой onAdd. userEvent имитирует настоящего пользователя: печать, клики, Enter */
function setup(onAdd = vi.fn(() => true)) {
  const user = userEvent.setup()
  render(<TodoForm onAdd={onAdd} />)
  return {
    user,
    onAdd,
    input: screen.getByRole('textbox', { name: 'Текст новой задачи' }),
    button: screen.getByRole('button', { name: 'Добавить' }),
  }
}

describe('TodoForm', () => {
  it('рендерится с полем ввода и кнопкой «Добавить»', () => {
    const { input, button } = setup()
    expect(input).toBeInTheDocument()
    expect(input).toHaveValue('')
    expect(button).toBeEnabled()
    // по умолчанию выбран тип «Невыполненная»
    expect(screen.getByRole('radio', { name: 'Невыполненная' })).toBeChecked()
  })

  it('ввод текста и клик «Добавить» → onAdd вызывается с текстом и типом, поле очищается', async () => {
    const { user, onAdd, input, button } = setup()
    await user.type(input, 'Купить хлеб')
    await user.click(button)

    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(onAdd).toHaveBeenCalledWith('Купить хлеб', false)
    expect(input).toHaveValue('')
  })

  it('Enter в поле работает так же, как кнопка', async () => {
    const { user, onAdd, input } = setup()
    await user.type(input, 'Полить цветы{Enter}')
    expect(onAdd).toHaveBeenCalledWith('Полить цветы', false)
  })

  it('выбран тип «Уже выполненная» → onAdd получает completed = true', async () => {
    const { user, onAdd, input, button } = setup()
    await user.click(screen.getByRole('radio', { name: 'Уже выполненная' }))
    await user.type(input, 'Оплатить интернет')
    await user.click(button)
    expect(onAdd).toHaveBeenCalledWith('Оплатить интернет', true)
  })

  it('пустая задача (одни пробелы) не отправляется: показывается ошибка', async () => {
    const { user, onAdd, input, button } = setup()
    await user.type(input, '   ')
    await user.click(button)

    expect(onAdd).not.toHaveBeenCalled()
    expect(screen.getByText('Введите текст задачи: пустую задачу добавить нельзя.')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  it('ошибка пропадает, как только пользователь начинает печатать', async () => {
    const { user, input, button } = setup()
    await user.click(button)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    await user.type(input, 'К')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('если задача не сохранилась (onAdd вернул false), текст остаётся в поле', async () => {
    const { user, input, button } = setup(vi.fn(() => false))
    await user.type(input, 'Не потерять этот текст')
    await user.click(button)
    expect(input).toHaveValue('Не потерять этот текст')
  })

  it('пока сервер сохраняет задачу, кнопка выключена и повторный Enter не создаёт дубль', async () => {
    let finishSaving
    const onAdd = vi.fn(() => new Promise((resolve) => (finishSaving = resolve)))
    const { user, input } = setup(onAdd)

    await user.type(input, 'Медленный сервер{Enter}')
    const savingButton = screen.getByRole('button', { name: 'Сохраняю…' })
    expect(savingButton).toBeDisabled()

    await user.type(input, '{Enter}')
    expect(onAdd).toHaveBeenCalledTimes(1)

    finishSaving(true)
    expect(await screen.findByRole('button', { name: 'Добавить' })).toBeEnabled()
    expect(input).toHaveValue('')
  })
})
