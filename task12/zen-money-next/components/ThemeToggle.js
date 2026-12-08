'use client'

import { useEffect } from 'react'
import { updateSettings, useSettings } from '@/lib/settings'

export default function ThemeToggle() {
  const { theme } = useSettings() // на сервере null, в браузере — сохранённая или системная тема
  const isDark = theme === 'dark'

  // Тема из localStorage → атрибут data-theme у <html>, от него зависят CSS-переменные
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-pressed={isDark}
      onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
    >
      <span className="theme-toggle__icon" aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      <span>{isDark ? 'Светлая тема' : 'Тёмная тема'}</span>
    </button>
  )
}
