/**
 * Подготовка перед каждым тестовым файлом.
 * jest-dom добавляет понятные проверки для DOM: toBeInTheDocument(), toHaveValue(), toBeDisabled()…
 * cleanup убирает отрисованные компоненты после каждого теста, чтобы тесты не влияли друг на друга.
 */
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Запасной вариант к настройке execArgv в vite.config.js: если localStorage / sessionStorage
// всё-таки не работают (встроенное хранилище Node.js 25+), подставляем рабочие из jsdom
for (const name of ['localStorage', 'sessionStorage']) {
  const fromJsdom = globalThis.jsdom?.window?.[name]
  if (fromJsdom && typeof globalThis[name]?.clear !== 'function') {
    Object.defineProperty(globalThis, name, { value: fromJsdom, configurable: true, writable: true })
  }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})
