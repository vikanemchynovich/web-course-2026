#!/usr/bin/env bash
# Проверка всех route handlers Zen-Money (app/api) через curl — те же запросы, что в лабораторной №10–11.
# Запуск: сначала в одном терминале `npm run dev`, потом в другом `npm run check` (или `bash check-api.sh`).
# Адрес можно поменять: BASE=http://localhost:3000/api bash check-api.sh

BASE="${BASE:-http://localhost:3000/api}"

# Красиво печатает JSON (нужен только Node.js, который и так стоит для сервера)
pretty() {
  node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{console.log(JSON.stringify(JSON.parse(s),null,2))}catch{console.log(s)}})"
}

# request МЕТОД ПУТЬ [JSON-тело] — печатает команду, код ответа и тело; тело сохраняет в $LAST
request() {
  local method="$1" path="$2" body="$3"
  echo
  if [ -n "$body" ]; then
    echo "\$ curl -s -X $method '$BASE$path' -H 'Content-Type: application/json' -d '$body'"
    # Тело передаём через стандартный ввод (@-), а не аргументом: curl.exe на Windows
    # перекодирует аргументы в Windows-1251, и кириллица дошла бы до сервера знаками «�»
    LAST=$(printf '%s' "$body" | curl -s -w '\n%{http_code}' -X "$method" "$BASE$path" \
      -H 'Content-Type: application/json; charset=utf-8' --data-binary @-)
  else
    echo "\$ curl -s -X $method '$BASE$path'"
    LAST=$(curl -s -w '\n%{http_code}' -X "$method" "$BASE$path")
  fi
  local status="${LAST##*$'\n'}"
  LAST="${LAST%$'\n'*}"
  echo "HTTP $status"
  echo "$LAST" | pretty
}

# id из последнего ответа
last_id() {
  echo "$LAST" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).id))"
}

if ! curl -s -o /dev/null "$BASE/categories"; then
  echo "Сервер $BASE не отвечает. Запустите его: npm run dev"
  exit 1
fi

echo "=================== УСПЕШНЫЕ ЗАПРОСЫ ==================="

echo; echo "--- GET /api/categories — все категории"
request GET /categories

echo; echo "--- POST /api/categories — новая категория"
request POST /categories '{"name":"Кафе","type":"expense"}'

echo; echo "--- POST /api/transactions — три операции"
request POST /transactions '{"amount":85000,"category_id":3,"date":"2026-12-01","comment":"Зарплата за ноябрь"}'
request POST /transactions '{"amount":1500.5,"category_id":1,"date":"2026-12-05","comment":"Продукты на неделю"}'
FOOD_ID=$(last_id)
request POST /transactions '{"amount":250,"category_id":2,"date":"2026-12-07"}'
TAXI_ID=$(last_id)

echo; echo "--- GET /api/transactions — все операции (новые сверху)"
request GET /transactions

echo; echo "--- GET /api/transactions/$FOOD_ID — одна операция (страница /transaction/[id])"
request GET "/transactions/$FOOD_ID"

echo; echo "--- GET /api/transactions с фильтрами (WHERE в SQL)"
request GET '/transactions?type=expense'
request GET '/transactions?category_id=1'
request GET '/transactions?from=2026-12-02&to=2026-12-06'

echo; echo "--- PUT /api/transactions/$FOOD_ID — изменить операцию"
request PUT "/transactions/$FOOD_ID" '{"amount":1720,"category_id":1,"date":"2026-12-05","comment":"Продукты + фрукты"}'

echo; echo "--- DELETE /api/transactions/$TAXI_ID — удалить операцию"
request DELETE "/transactions/$TAXI_ID"

echo
echo "=================== ОШИБКИ: сервер не доверяет клиенту ==================="

echo; echo "--- 400: неверные данные операции"
request POST /transactions '{"amount":-5,"category_id":1,"date":"2026-12-08"}'
request POST /transactions '{"amount":"100","category_id":1,"date":"2026-12-08"}'
request POST /transactions '{"amount":100,"category_id":999,"date":"2026-12-08"}'
request POST /transactions '{"amount":100,"category_id":1,"date":"08.12.2026"}'
request POST /transactions '{"amount":100,"category_id":1,"date":"2026-12-08'

echo; echo "--- 400: неверные фильтры"
request GET '/transactions?type=salary'
request GET '/transactions?from=2026-12-10&to=2026-12-01'
request GET '/transactions?category_id=1%20OR%201=1'

echo; echo "--- 404 / 400: несуществующий или неверный id"
request GET /transactions/999
request GET /transactions/abc
request PUT /transactions/999 '{"amount":100,"category_id":1,"date":"2026-12-08"}'
request DELETE /transactions/999
request DELETE "/transactions/$TAXI_ID"

echo; echo "--- 400 / 409: категории"
request POST /categories '{"name":"Подарки"}'
request POST /categories '{"name":"кафе","type":"expense"}'

echo; echo "--- 404: неизвестный маршрут"
request GET /users
