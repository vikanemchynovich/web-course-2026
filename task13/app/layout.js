import Link from 'next/link'
import { Suspense } from 'react'
import Nav, { NavFallback } from '@/components/Nav'
import ThemeToggle from '@/components/ThemeToggle'
import { ToastProvider } from '@/components/ToastProvider'
import StorageNotice from '@/components/StorageNotice'
import './globals.css'

export const metadata = {
  title: {
    default: 'Zen-Money',
    template: '%s · Zen-Money',
  },
  description: 'Учёт доходов и расходов на Next.js: страницы и API в одном проекте, данные в SQLite',
}

// Тему ставим до первой отрисовки, чтобы страница не мигала светлой темой.
// Этот скрипт меняет атрибут data-theme у <html>, поэтому у <html> стоит suppressHydrationWarning
const themeScript = `
try {
  var saved = JSON.parse(localStorage.getItem('zen-money:settings') || '{}').theme;
  document.documentElement.dataset.theme = saved === 'dark' || saved === 'light'
    ? saved
    : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
} catch (e) {}
`

export default function RootLayout({ children }) {
  return (
    <html lang="ru" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ToastProvider>
          <div className="page">
            <header className="header">
              <Link href="/" className="logo" aria-label="Zen-Money — на главную">
                Zen<span className="logo__dash">-</span>Money
              </Link>
              {/* Nav читает текущий адрес (usePathname). На странице /edit/[id] адрес известен
                  только во время запроса, поэтому Nav обёрнут в Suspense */}
              <Suspense fallback={<NavFallback />}>
                <Nav />
              </Suspense>
              <ThemeToggle />
            </header>
            <main className="main">{children}</main>
            <StorageNotice />
          </div>
        </ToastProvider>
      </body>
    </html>
  )
}
