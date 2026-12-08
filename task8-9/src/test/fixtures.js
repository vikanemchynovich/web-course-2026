/** Готовые задачи для тестов, чтобы не повторять одни и те же объекты в каждом файле */

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR

/** «Сейчас» во всех тестах с датами: 8 декабря 2026, 15:00 по местному времени */
export const NOW = new Date(2026, 11, 8, 15, 0, 0).getTime()

/** Задача с разумными значениями по умолчанию; нужные поля передаются вторым аргументом */
export function makeTask(id, overrides = {}) {
  return { id, text: `Задача ${id}`, completed: false, createdAt: NOW, ...overrides }
}
