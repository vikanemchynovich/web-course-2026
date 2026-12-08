import { memo } from 'react'

/**
 * @typedef {Object} StatsProps
 * @property {number} total      Всего задач
 * @property {number} active     Невыполненных
 * @property {number} completed  Выполненных
 */

/**
 * Счётчики «Осталось / Выполнено» и полоса прогресса.
 * Получает только числа, поэтому при правке текста задачи не перерисовывается.
 * @param {StatsProps} props
 */
function Stats({ total, active, completed }) {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100)

  return (
    <section className="stats" aria-label="Статистика">
      <p className="stats__counter" aria-live="polite">
        Осталось: <b>{active}</b>, Выполнено: <b>{completed}</b>
      </p>
      <p className="stats__total">Всего: {total}</p>
      <div
        className="stats__bar"
        role="progressbar"
        aria-label="Доля выполненных задач"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span className="stats__fill" style={{ width: `${percent}%` }} />
      </div>
    </section>
  )
}

export default memo(Stats)
