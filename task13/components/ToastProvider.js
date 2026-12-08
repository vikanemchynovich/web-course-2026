'use client'

import Link from 'next/link'
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

/**
 * Уведомления. Провайдер стоит в layout.js, поэтому уведомление переживает переход
 * между страницами: «Изменения сохранены» видно уже на главной после редактирования.
 */
const ToastContext = createContext(null)
const MAX_TOASTS = 4

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  /** showToast('текст', { kind: 'success' | 'error' | 'info', title, action: { href, label } }) */
  const showToast = useCallback(
    (message, { kind = 'success', title = '', action = null } = {}) => {
      const id = nextId.current++
      setToasts((current) => [...current, { id, message, kind, title, action }].slice(-MAX_TOASTS))
      setTimeout(() => dismiss(id), kind === 'error' ? 9000 : 4500)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
            <div className="toast__body">
              {toast.title && <strong className="toast__title">{toast.title}</strong>}
              <p className="toast__text">{toast.message}</p>
              {toast.action && (
                <Link className="toast__action" href={toast.action.href} onClick={() => dismiss(toast.id)}>
                  {toast.action.label}
                </Link>
              )}
            </div>
            <button className="toast__close" type="button" aria-label="Закрыть уведомление" onClick={() => dismiss(toast.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
