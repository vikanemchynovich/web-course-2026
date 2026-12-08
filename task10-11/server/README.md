# Zen-Money API — лабораторная №10–11, backend

Собственный REST-сервер на **Node.js + Express** с базой данных **SQLite** (`better-sqlite3`). Делает то, что раньше делал за нас `json-server`: хранит категории и операции, фильтрует их SQL-запросами и проверяет всё, что присылает клиент.

Фронтенд к этому серверу лежит в `../client`. Общий порядок запуска (сначала сервер, потом клиент) описан в `../README.md`.

## Установка и запуск

Нужен Node.js 20 или новее.

```bash
cd task10-11/server
npm install        # express, better-sqlite3, cors
npm start          # то же, что node server.js → http://localhost:3001
```

`better-sqlite3` — нативный модуль, то есть внутри у него код на C++. Используется ветка 12 (`^12.11.1`): при `npm install` она скачивает готовую сборку под вашу систему и ничего не компилирует, поддерживает Node.js с 20 по 26.

Свежая ветка 13 при установке из `package-lock.json` начинает компилировать модуль из исходников. Для этого нужен компилятор C++: на Windows это Visual Studio Build Tools, без них установка падает. Кроме того, ветка 13 требует Node.js 22 или новее.

При запуске в консоли появится:

```
Добавлены стартовые категории: Еда, Транспорт, Зарплата   ← только при первом запуске
Zen-Money API: http://localhost:3001
База данных: …/task10-11/server/database.sqlite
```

Другие команды:

```bash
npm run dev        # то же, но сервер сам перезапускается при изменении кода (node --watch)
npm run check      # прогнать все роуты через curl (сервер должен быть запущен в другом терминале)
```

Файл базы `database.sqlite` создаётся автоматически рядом с `server.js`. Чтобы начать с чистой базы, остановите сервер и удалите этот файл. В git он не попадает (см. `.gitignore`).

## Структура

| Файл | Что в нём |
|---|---|
| `server.js` | Точка входа: `express.json()` и `cors()` глобально, подключение роутов, 404 для неизвестных адресов, обработчик некорректного JSON, запуск на порту 3001 |
| `db.js` | Подключение к SQLite, создание таблиц (`CREATE TABLE IF NOT EXISTS`), стартовые категории при первом запуске |
| `routes/categories.js` | `GET /categories`, `POST /categories` |
| `routes/transactions.js` | `GET /transactions` (с фильтрами), `POST`, `PUT /:id`, `DELETE /:id` |
| `validation.js` | Проверка тела запроса, id в адресе и query-параметров |
| `http.js` | Единый формат ошибок `{ "error": "..." }` и ответ 500 |
| `check-api.sh` | Проверка всех роутов через `curl` |
| `api-check-log.txt` | Полный лог этой проверки |

Самый длинный файл — `validation.js`, около 140 строк.

## База данных

```sql
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense'))
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,
  category_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  comment TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

- Таблицы создаются при старте сервера, если их ещё нет.
- Если таблица `categories` пустая, добавляются три категории: «Еда» и «Транспорт» (расход), «Зарплата» (доход).
- Включена проверка внешних ключей (`PRAGMA foreign_keys = ON`). В SQLite она по умолчанию выключена.

## API

Все ответы — JSON. Ошибки всегда в формате `{ "error": "понятный текст" }`.

| Метод | Роут | Что делает | Успех | Ошибки |
|---|---|---|---|---|
| GET | `/categories` | все категории | 200 | 500 |
| POST | `/categories` | создать категорию `{ name, type }` | 201 + категория | 400, 409 (такая уже есть), 500 |
| GET | `/transactions` | все операции, новые сверху; фильтры `?category_id=`, `?type=`, `?from=&to=` | 200 | 400 (неверный фильтр), 500 |
| POST | `/transactions` | создать операцию `{ amount, category_id, date, comment? }` | 201 + операция | 400, 500 |
| PUT | `/transactions/:id` | заменить операцию целиком (те же поля, что в POST) | 200 + операция | 400, 404, 500 |
| DELETE | `/transactions/:id` | удалить операцию | 200 + удалённая операция | 400, 404, 500 |

К каждой операции в ответе добавлены `category_name` и `type` из таблицы категорий (через `JOIN`), чтобы фронтенду не приходилось искать их самому:

```json
{ "id": 2, "amount": 1500.5, "category_id": 1, "date": "2026-12-05",
  "comment": "Продукты на неделю", "category_name": "Еда", "type": "expense" }
```

### Фильтры — в SQL, а не на клиенте

`GET /transactions` собирает `WHERE` только из тех условий, что пришли в запросе. Сами значения передаются в базу параметрами (`@type`, `@from`…), поэтому подставить в запрос посторонний SQL невозможно. Например, `?category_id=1 OR 1=1` получит ответ 400.

| Параметр | Условие в SQL | Пример |
|---|---|---|
| `category_id` | `t.category_id = @categoryId` | `?category_id=1` |
| `type` | `c.type = @type` (тип хранится у категории) | `?type=expense` |
| `from` | `t.date >= @from` (включительно) | `?from=2026-12-01` |
| `to` | `t.date <= @to` (включительно) | `?to=2026-12-31` |

Параметры можно сочетать: `?type=expense&from=2026-12-01&to=2026-12-31`. Посмотреть, какой SQL на самом деле выполняется, можно так:

```bash
DEBUG_SQL=1 npm start                # macOS / Linux / Git Bash
$env:DEBUG_SQL=1; npm start          # Windows PowerShell
```

В консоли сервера после запроса появится:

```
SELECT … FROM transactions AS t JOIN categories AS c ON c.id = t.category_id
WHERE c.type = 'expense' AND t.date >= '2026-12-01' AND t.date <= '2026-12-31' ORDER BY t.date DESC, t.id DESC
```

Значения в кавычках подставляет только печать: в базу они уходят отдельно, параметрами.

## Проверки на сервере

Сервер не доверяет клиенту и проверяет всё сам, даже если фронтенд уже проверил.

**Операция** (POST и PUT):
- `amount` — именно число (строка `"100"` не подойдёт), больше 0, не больше 1 000 000 000, не больше двух знаков после точки;
- `category_id` — целое положительное число, и такая категория должна быть в базе;
- `date` — строка `YYYY-MM-DD`, причём реальная дата (`2026-02-30` не пройдёт);
- `comment` — необязательная строка до 500 символов; пустая сохраняется как `null`;
- лишние поля в теле (`id`, `type` и т. п.) игнорируются.

**Категория:** `name` — непустая строка до 50 символов; `type` — `"income"` или `"expense"`; та же категория с тем же типом уже есть → 409 (регистр не важен: «кафе» = «Кафе»).

**id в адресе:** `/transactions/abc` или `/transactions/0` → 400. Несуществующий `/transactions/999` → 404.

**Фильтры:** `category_id` — целое число, `type` — `income`/`expense`, `from` и `to` — даты `YYYY-MM-DD`, `from` не позже `to`.

**Тело запроса:** без `Content-Type: application/json`, массив вместо объекта или битый JSON → 400.

**Кодировка:** если `name` или `comment` пришли не в UTF-8 (вместо букв символы «�»), ответ 400, и мусор в базу не попадает. Подробнее — в разделе ниже.

## Кириллица в curl на Windows

Если на Windows отправить русский текст обычной командой `curl … -d '{"name":"Кафе"}'`, в базе вместо букв окажутся знаки «�». Это касается и запуска из Git Bash. Причина: `curl.exe` перекодирует текст из командной строки в Windows-1251, а сервер ждёт UTF-8. Сейчас сервер такой запрос отклонит с ошибкой 400 и подсказкой.

Как отправлять кириллицу правильно:

- **Thunder Client или Postman:** отправляют UTF-8 сами, ничего настраивать не нужно.
- **Git Bash:** тело через стандартный ввод. Так работает и `check-api.sh`:
  ```bash
  printf '%s' '{"name":"Кафе","type":"expense"}' | curl -s -X POST http://localhost:3001/categories -H 'Content-Type: application/json' --data-binary @-
  ```
- **cmd или любой терминал:** сохраните тело в файл в кодировке UTF-8 (VS Code сохраняет так по умолчанию) и отправьте файл:
  ```
  curl -X POST http://localhost:3001/categories -H "Content-Type: application/json" --data-binary @body.json
  ```
- **PowerShell:**
  ```powershell
  $body = '{"name":"Кафе","type":"expense"}'
  Invoke-RestMethod -Method Post -Uri http://localhost:3001/categories -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($body))
  ```
- **Где угодно:** буквы можно записать кодами JSON, они состоят только из латиницы: `{"name":"Кафе","type":"expense"}` — это «Кафе».

Если «�» уже попали в базу, проще всего начать заново: остановите сервер, удалите `database.sqlite` и запустите сервер снова.

### Ошибки сервера (500)

Каждый роут обёрнут в `try/catch`. Если внутри что-то сломалось (например, недоступна база), клиент получает `500` и `{ "error": "Внутренняя ошибка сервера: не удалось получить операции." }`, а подробности пишутся в консоль сервера. Сервер при этом продолжает работать и отвечать на другие запросы. Это проверено: таблицу `transactions` удаляли прямо во время работы сервера.

## Проверка без фронтенда

Скрипт `check-api.sh` по очереди вызывает все шесть роутов через `curl` и печатает команду, код ответа и тело:

```bash
npm start          # терминал 1
npm run check      # терминал 2
```

Скрипту нужны `bash` и `curl`. На Windows запускайте его в Git Bash, либо повторите те же запросы в Thunder Client или Postman.

Полный лог на чистой базе — в `api-check-log.txt`: 25 запросов, из них 11 успешных и 14 проверок ошибок. Ниже по одному успешному запросу каждого типа и несколько ошибок.

### GET

```
$ curl -s -X GET 'http://localhost:3001/transactions?type=expense'
HTTP 200
[
  {
    "id": 3,
    "amount": 250,
    "category_id": 2,
    "date": "2026-12-07",
    "comment": null,
    "category_name": "Транспорт",
    "type": "expense"
  },
  {
    "id": 2,
    "amount": 1500.5,
    "category_id": 1,
    "date": "2026-12-05",
    "comment": "Продукты на неделю",
    "category_name": "Еда",
    "type": "expense"
  }
]
```

### POST

```
$ curl -s -X POST 'http://localhost:3001/transactions' -H 'Content-Type: application/json' -d '{"amount":1500.5,"category_id":1,"date":"2026-12-05","comment":"Продукты на неделю"}'
HTTP 201
{
  "id": 2,
  "amount": 1500.5,
  "category_id": 1,
  "date": "2026-12-05",
  "comment": "Продукты на неделю",
  "category_name": "Еда",
  "type": "expense"
}
```

### PUT

```
$ curl -s -X PUT 'http://localhost:3001/transactions/2' -H 'Content-Type: application/json' -d '{"amount":1720,"category_id":1,"date":"2026-12-05","comment":"Продукты + фрукты"}'
HTTP 200
{
  "id": 2,
  "amount": 1720,
  "category_id": 1,
  "date": "2026-12-05",
  "comment": "Продукты + фрукты",
  "category_name": "Еда",
  "type": "expense"
}
```

### DELETE

```
$ curl -s -X DELETE 'http://localhost:3001/transactions/3'
HTTP 200
{
  "message": "Операция с id 3 удалена.",
  "deleted": {
    "id": 3,
    "amount": 250,
    "category_id": 2,
    "date": "2026-12-07",
    "comment": null,
    "category_name": "Транспорт",
    "type": "expense"
  }
}
```

### Ошибки

```
$ curl -s -X POST 'http://localhost:3001/transactions' -H 'Content-Type: application/json' -d '{"amount":-5,"category_id":1,"date":"2026-12-08"}'
HTTP 400
{
  "error": "Поле amount должно быть больше 0."
}

$ curl -s -X POST 'http://localhost:3001/transactions' -H 'Content-Type: application/json' -d '{"amount":100,"category_id":999,"date":"2026-12-08"}'
HTTP 400
{
  "error": "Категория с id 999 не существует."
}

$ curl -s -X DELETE 'http://localhost:3001/transactions/999'
HTTP 404
{
  "error": "Операция с id 999 не найдена."
}
```
