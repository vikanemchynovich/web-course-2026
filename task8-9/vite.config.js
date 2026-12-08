import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// В Node.js 25+ есть свой встроенный localStorage. Без флага --localstorage-file он не работает,
// но перекрывает рабочий localStorage из jsdom — и тесты падают с «localStorage.clear is not a function».
// Поэтому тестовым процессам выключаем встроенное хранилище Node. Флаг есть начиная с Node 22
// (Node 20 его не знает и не запустится с ним), а на Node 20 и 22 встроенное хранилище и так выключено.
const nodeMajor = Number(process.versions.node.split('.')[0])
const testExecArgv = nodeMajor >= 22 ? ['--no-experimental-webstorage'] : []

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Относительные пути в сборке: папку dist можно открыть из любой подпапки (например, на GitHub Pages)
  base: './',
  // Настройки Vitest (npm test). Vitest читает этот же файл, поэтому JSX в тестах работает так же, как в приложении
  test: {
    environment: 'jsdom', // браузерное окружение (document, localStorage) для тестов компонентов
    execArgv: testExecArgv,
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
    reporters: ['tree'], // в терминале — дерево «файл → группа → тест»
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/**/*.test.{js,jsx}', 'src/test/**', 'src/main.jsx'],
      reporter: ['text', 'html'],
    },
  },
})
