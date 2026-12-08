'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/', label: 'Операции', icon: '☰' },
  { href: '/add', label: 'Добавить', icon: '+' },
]

function NavLinks({ pathname }) {
  return (
    <nav className="nav" aria-label="Разделы">
      {LINKS.map(({ href, label, icon }) => {
        const active = pathname === href
        return (
          // next/link переходит между страницами без перезагрузки: меняется только содержимое <main>
          <Link key={href} href={href} className={`nav__link${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined}>
            <span className="nav__icon" aria-hidden="true">{icon}</span>
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export default function Nav() {
  return <NavLinks pathname={usePathname()} />
}

/** Пока адрес неизвестен (предварительная отрисовка) — те же ссылки без подсветки */
export function NavFallback() {
  return <NavLinks pathname={null} />
}
