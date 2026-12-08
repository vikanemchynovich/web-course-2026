import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SortSelect from './SortSelect.jsx'
import { SORTS } from '../config/sorts.js'

describe('SortSelect', () => {
  it('пункты списка строятся из конфига, выбран переданный value', () => {
    render(<SortSelect sorts={SORTS} value="oldest" onChange={vi.fn()} />)
    const select = screen.getByRole('combobox', { name: 'Сортировка' })
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(SORTS.map((sort) => sort.label))
    expect(select).toHaveValue('oldest')
  })

  it('выбор пункта вызывает onChange с id сортировки', async () => {
    const onChange = vi.fn()
    render(<SortSelect sorts={SORTS} value="newest" onChange={onChange} />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Сортировка' }), 'По алфавиту: А → Я')
    expect(onChange).toHaveBeenCalledWith('az')
  })
})
