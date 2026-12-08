import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Filters from './Filters.jsx'
import { FILTERS } from '../config/filters.js'

describe('Filters', () => {
  it('кнопки строятся из конфига, выбранная отмечена aria-pressed', () => {
    render(<Filters filters={FILTERS} activeId="active" onChange={vi.fn()} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons.map((button) => button.textContent)).toEqual(FILTERS.map((filter) => filter.label))
    expect(screen.getByRole('button', { name: 'Активные' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Все' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('клик по фильтру вызывает onChange с его id', async () => {
    const onChange = vi.fn()
    render(<Filters filters={FILTERS} activeId="all" onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Завершённые' }))
    expect(onChange).toHaveBeenCalledWith('completed')
  })
})
