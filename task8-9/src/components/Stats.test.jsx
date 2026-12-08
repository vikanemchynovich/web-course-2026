import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import Stats from './Stats.jsx'

describe('Stats', () => {
  it('показывает счётчики и процент выполненных (1 из 3 → 33%)', () => {
    render(<Stats total={3} active={2} completed={1} />)
    expect(screen.getByText(/Осталось:/)).toHaveTextContent('Осталось: 2, Выполнено: 1')
    expect(screen.getByText('Всего: 3')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '33')
  })

  it('при пустом списке процент 0, а не NaN (нет деления на ноль)', () => {
    render(<Stats total={0} active={0} completed={0} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })
})
