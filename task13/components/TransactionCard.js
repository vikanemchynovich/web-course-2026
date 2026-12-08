'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { TYPE_LABELS, formatDate, formatSigned } from '@/lib/format'

/** Карточка операции: доход — зелёная, расход — красная */
export default function TransactionCard({ transaction, confirming, deleting, onDelete, onConfirm, onCancel }) {
  const { id, type, amount, date, comment, category_name: categoryName } = transaction
  const cancelRef = useRef(null)
  const deleteRef = useRef(null)
  const wasConfirming = useRef(false)

  // Фокус для клавиатуры: при вопросе «Удалить?» — на «Нет», после отмены — обратно на «Удалить»
  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
    else if (wasConfirming.current) deleteRef.current?.focus()
    wasConfirming.current = confirming
  }, [confirming])

  const label = `«${categoryName}» от ${formatDate(date)}`

  return (
    <li
      className={`tx tx--${type}${confirming ? ' is-confirming' : ''}`}
      data-id={id}
      onKeyDown={(event) => event.key === 'Escape' && confirming && onCancel()}
    >
      <span className="tx__badge">{TYPE_LABELS[type]}</span>
      <p className="tx__amount">{formatSigned(amount, type === 'income' ? 1 : -1)}</p>
      <p className="tx__meta">
        {/* Название ведёт на страницу подробностей /transaction/[id] */}
        <Link className="tx__category" href={`/transaction/${id}`}>{categoryName}</Link>
        <time className="tx__date" dateTime={date}>{formatDate(date)}</time>
      </p>
      {comment && <p className="tx__comment">{comment}</p>}

      {confirming ? (
        <div className="tx__actions tx__actions--confirm">
          <span className="tx__confirm-text">Удалить операцию?</span>
          <button className="button button--small button--danger" type="button" disabled={deleting} onClick={onConfirm} data-action="confirm-delete">
            {deleting ? 'Удаляем…' : 'Да, удалить'}
          </button>
          <button ref={cancelRef} className="button button--small button--ghost" type="button" disabled={deleting} onClick={onCancel} data-action="cancel-delete">
            Нет
          </button>
        </div>
      ) : (
        <div className="tx__actions">
          <Link className="icon-button" href={`/transaction/${id}`} aria-label={`Подробнее об операции ${label}`} data-action="details">
            Подробнее →
          </Link>
          {/* Редактирование — отдельная страница /edit/[id], переход через next/link */}
          <Link className="icon-button" href={`/edit/${id}`} aria-label={`Изменить операцию ${label}`} data-action="edit">
            ✎ Изменить
          </Link>
          <button ref={deleteRef} className="icon-button icon-button--danger" type="button" onClick={onDelete} aria-label={`Удалить операцию ${label}`} data-action="delete">
            ✕ Удалить
          </button>
        </div>
      )}
    </li>
  )
}
