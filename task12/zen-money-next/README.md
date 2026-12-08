# Zen-Money на Next.js — лабораторная №12–13, часть 1

Zen-Money (учёт доходов и расходов), перенесённый на **Next.js 16 (App Router, JavaScript)**. Интерфейс сделан на React-компонентах, а бэкенд из лабораторной №10–11 (Express + SQLite) живёт внутри проекта в виде **Route Handlers** в `app/api/`. Страницы и API работают на одном адресе одним процессом.

Проект создан командой:

```bash
npx create-next-app@latest zen-money-next --js --app --eslint --no-tailwind --no-src-dir
```

## Запуск

Нужен Node.js 20.9 или новее.

```bash
cd zen-money-next
npm install
npm run dev        # → http://localhost:3000
```

Отдельный сервер больше не нужен: `npm run dev` поднимает и страницы, и API.

Другие команды:

```bash
npm run build && npm start   # production-сборка и запуск
npm run lint                 # ESLint (правила Next.js и React Hooks)
npm run check                # прогнать все 6 сценариев API через curl (при запущенном npm run dev)
```

## База данных

Файл `data/database.sqlite` **создаётся автоматически** при первом запросе к API. Его не нужно создавать руками, и в git он не попадает (`.gitignore`). При создании `lib/db.js`:

1. открывает файл (если файла нет, SQLite создаёт его, а папку `data/` создаёт код);
2. создаёт таблицы `categories` и `transactions` командой `CREATE TABLE IF NOT EXISTS`, структура **та же, что в лабораторной №10–11**;
3. если категорий нет, добавляет стартовые: «Еда», «Транспорт», «Зарплата».

Чтобы начать с чистой базы, остановите сервер и удалите папку `data/`.

### Тот же файл базы, что у Express-сервера

Таблицы совпадают, поэтому Next.js может работать прямо с базой из лабораторной №10–11. Путь задаётся переменной `DB_PATH` относительно папки проекта:

```bash
# bash / Git Bash
DB_PATH=../task10-11/server/database.sqlite npm run dev
```

```powershell
# PowerShell
$env:DB_PATH="../task10-11/server/database.sqlite"; npm run dev
```

Я проверил это в обе стороны: Next.js отдаёт ровно те операции, которые создал Express-сервер, а запись, добавленную через Next.js, видит Express. Одновременно запускать оба сервера на одном файле не стоит, лучше по очереди.

## Структура

```
zen-money-next/
├── app/
│   ├── layout.js                    общий каркас: шапка, навигация (next/link), тема, уведомления
│   ├── page.js                      «/» — список операций + сводка
│   ├── add/page.js                  «/add» — форма добавления (+ своя категория)
│   ├── edit/[id]/page.js            «/edit/5» — редактирование операции
│   ├── not-found.js                 страница 404
│   ├── globals.css                  стили (из лабораторной №10–11) + светлая/тёмная тема
│   └── api/                         ← бэкенд: Route Handlers
│       ├── route.js                 GET /api — список маршрутов
│       ├── categories/route.js      GET, POST
│       ├── transactions/route.js    GET (фильтры из searchParams), POST
│       ├── transactions/[id]/route.js  PUT, DELETE (+ GET для страницы редактирования)
│       └── [...path]/route.js       любой другой /api/… → 404 { error }
├── components/                      React-компоненты (клиентские — с 'use client')
├── hooks/useCategories.js           загрузка категорий
├── lib/
│   ├── db.js                        ← одно подключение к SQLite для всех route handlers
│   ├── queries.js                   общие SQL-запросы операций
│   ├── validation.js                серверная валидация (без изменений из лабы 10–11)
│   ├── http.js                      ответы { error } и разбор JSON
│   ├── api.js                       fetch-функции для клиента: относительные пути /api/…
│   ├── formValidation.js            клиентская проверка форм
│   ├── settings.js                  localStorage: тема и последний фильтр
│   └── format.js                    деньги, даты, склонения
├── check-api.sh / api-check-log.txt проверка API через curl и её лог
└── data/database.sqlite             появляется сам, в git не попадает
```

## Как требования выполнены

### 1–2. Каркас и интерфейс

- `app/page.js` — **список операций и сводка** «Доходы / Расходы / Баланс». Доходы показаны зелёным, расходы красным. Сводка считается по загруженному списку. На этой же странице фильтры по типу, категории и датам и удаление с подтверждением прямо в карточке.
- `app/add/page.js` — **форма добавления**: тип, сумма, категория, дата, комментарий. Рядом форма своей категории, новая категория сразу выбирается в форме операции.
- `app/edit/[id]/page.js` — редактирование. Это третий маршрут, сверх минимума: ссылка «✎ Изменить» в карточке.
- **Вся навигация через `next/link`**: меню в шапке, «← К списку операций», «Изменить», «Отмена», ссылка «Открыть список →» в уведомлении. Переходы не перезагружают страницу. Тег `<a href>` в JSX не используется ни разу.

### 3. Бэкенд → Route Handlers

Логика та же, что в Express, поменялась только «обёртка»:

| Express (лаба 10–11) | Next.js (сейчас) |
|---|---|
| `categoriesRouter.get('/', (req, res) => …)` | `export async function GET()` в `app/api/categories/route.js` |
| `transactionsRouter.put('/:id', …)` | `export async function PUT(request, { params })` в `app/api/transactions/[id]/route.js` |
| `req.params.id` | `const { id } = await params` |
| `req.query.type` | `request.nextUrl.searchParams` |
| `req.body` (после `express.json()`) | `await request.json()` (битый JSON → 400) |
| `res.status(201).json(data)` | `Response.json(data, { status: 201 })` |
| `app.use((req, res) => 404)` | `app/api/[...path]/route.js` |
| неизвестный метод | Next.js сам отвечает 405 |

Фильтры `GET /api/transactions?type=expense&from=2026-12-01` route handler читает из `searchParams` и превращает в `WHERE` SQL-запроса с параметрами `@name`. Тексты ошибок и статусы те же: 400, 404, 409, 500. Лог `api-check-log.txt` совпадает с логом Express-версии: 11 успешных ответов и 14 ошибок.

### 4. `lib/db.js` — одно подключение

`getDb()` открывает базу один раз и кладёт подключение в `globalThis`. В режиме разработки Next.js перезагружает изменённые модули, и обычная переменная модуля обнулялась бы; `globalThis` это переживает. Все route handlers импортируют `getDb` из `@/lib/db`, а `new Database(...)` встречается только в этом файле. База открывается лениво, при первом запросе, поэтому `next build` её не трогает.

### 5. Клиентские компоненты

Компоненты, которые ходят в `/api/...` или используют `useState`, `useEffect` и обработчики событий, начинаются с `'use client'`:
- `TransactionsDashboard`, `Filters`, `TransactionCard`;
- `AddTransactionView`, `EditTransactionView`, `TransactionForm`, `CategoryForm`;
- `Nav`, `ThemeToggle`, `ToastProvider`.

Сами страницы (`page.js`) остаются серверными компонентами: они экспортируют `metadata` (заголовок вкладки) и просто выводят клиентские компоненты.

Запросы идут по **относительным путям** (`fetch('/api/transactions')` в `lib/api.js`): без `http://localhost:3001` и без CORS.

## Особенность Next.js 16: Cache Components

`create-next-app` теперь включает в `next.config.mjs` настройку `cacheComponents: true`. Из-за неё понадобились две вещи.

- **`await connection()` в `GET`-обработчиках.** `better-sqlite3` синхронный, и Next.js выполнил бы запрос к базе ещё при сборке и навсегда отдавал бы тот список. `connection()` из `next/server` говорит Next.js ждать настоящего запроса. Так советует документация Next.js как раз для `better-sqlite3`. В таблице `next build` все `/api/*` отмечены `ƒ (Dynamic)`.
- **`<Suspense>` на странице `/edit/[id]`.** `id` известен только во время запроса, поэтому компонент с `useParams()` обёрнут в `Suspense`: Next.js заранее отрисовывает заглушку «Загружаем…», а форму — уже в браузере.

## localStorage

Хранится только ключ `zen-money:settings` вида `{ theme, filters }`: тема и последний фильтр. Операции хранятся в SQLite.

Компоненты читают настройки через `useSyncExternalStore` (`lib/settings.js`). На сервере используются значения по умолчанию, в браузере — сохранённые, и React переключается между ними без ошибок гидратации.

## Проверка

- `npm run lint` — без замечаний; `npm run build` — без предупреждений.
- `npm run check` — все сценарии API через curl, лог в `api-check-log.txt`.
- Автотест в браузере (Playwright), 70 проверок в `next dev` и 70 в `next start`, все прошли. Что проверялось:
  - навигация без перезагрузки;
  - запросы идут только на относительные `/api/…`;
  - POST, PUT, DELETE и создание категории через интерфейс;
  - фильтры уходят в `searchParams`;
  - сводка считается правильно;
  - в localStorage только настройки;
  - ошибки 400, 404, 409, 500 показываются пользователю;
  - страница 404 работает;
  - на ширине 375 px нет горизонтальной прокрутки;
  - **нет ошибок и предупреждений в консоли браузера** (включая гидратацию) **и в терминале Next.js**.
