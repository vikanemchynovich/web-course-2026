import Link from 'next/link'

export const metadata = { title: 'Страница не найдена' }

export default function NotFound() {
  return (
    <div className="not-found panel">
      <p className="not-found__code">404</p>
      <h1 className="page-title">Такой страницы нет</h1>
      <p>Возможно, адрес набран с ошибкой.</p>
      <Link className="button button--primary" href="/">На главную</Link>
    </div>
  )
}
