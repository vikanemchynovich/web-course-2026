/** Заглушка «Загружаем…» и блок ошибки загрузки с кнопкой «Повторить» */

export function Loading({ text = 'Загружаем…' }) {
  return (
    <div className="list-state" data-kind="loading" role="status">
      <p className="list-state__loading"><span className="spinner" aria-hidden="true" />{text}</p>
    </div>
  )
}

export function LoadError({ title, error, onRetry, children }) {
  return (
    <div className="list-state" data-kind="error" role="alert">
      <p className="list-state__title">{title}</p>
      <p className="list-state__text">{error.title}. {error.message}</p>
      {onRetry && <button className="button button--small button--primary" type="button" onClick={onRetry}>Повторить</button>}
      {children}
    </div>
  )
}
