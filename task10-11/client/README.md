# Zen-Money — клиент

Фронтенд на чистом JavaScript (ES-модули) к серверу из папки `../server`.

```bash
# сначала в другом терминале: cd ../server && npm install && npm start
npm start        # → http://localhost:5173
```

Зависимостей нет, `npm install` не нужен. Адрес сервера задаётся константой `API_URL` в `js/api.js` (по умолчанию `http://localhost:3001`).

| Модуль | Отвечает за |
|---|---|
| `js/api.js` | все запросы к серверу: `getCategories`, `createCategory`, `getTransactions(filters)`, `createTransaction`, `updateTransaction`, `deleteTransaction`; класс `ApiError` |
| `js/ui.js` | отрисовку: карточки операций, сводку, выпадающие списки, ошибки у полей, уведомления, тему |
| `js/main.js` | точку входа: состояние, обработчики событий, связь api ↔ ui, подсчёт сводки |
| `js/validation.js` | клиентскую проверку форм (для удобства, серверную она не заменяет) |
| `js/settings.js` | localStorage: тему и последний фильтр, больше ничего |

Подробности (порядок запуска, фильтрация на сервере, валидация, ошибки) — в `../README.md`.
