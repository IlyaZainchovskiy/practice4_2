# Inventory API

REST API інвентаризації на **Node.js / TypeScript / Express** з **PostgreSQL**, інтеграційними тестами (**Jest + supertest**) та unit-тестами для бізнес-логіки дозамовлення.

![CI](https://github.com/YOUR_GITHUB_USERNAME/practice4_2/actions/workflows/test.yml/badge.svg)

## Скрін результатів тестів 
<img width="1105" height="1174" alt="зображення" src="https://github.com/user-attachments/assets/c5151dc9-0908-489b-972c-2cf4109b7cd8" />


## Можливості

| Метод | Ендпоінт | Опис |
|-------|----------|------|
| `POST` | `/products` | Створення товару (`name`, `sku`, `quantity`, `price`) |
| `POST` | `/products/:id/adjust` | Коригування залишку (`delta`, `reason`: `purchase` \| `sale` \| `loss`) |
| `GET` | `/products/low-stock` | Товари з `quantity` нижче `threshold` |
| `POST` | `/transfers` | Переміщення між складами |
| `GET` | `/products/:id/movements` | Історія руху товару |
| `GET` | `/reports/stock` | Зведений звіт по складу |

## Вимоги

- [Node.js](https://nodejs.org/) 20+
- [Docker](https://www.docker.com/) (для локальної тестової БД)
- npm

## Локальний запуск тестів

### 1. Підняти тестову PostgreSQL

У корені проєкту:

```bash
docker compose -f docker-compose.test.yml up -d
```

Контейнер слухає порт **5433** (`inventory` / `inventory` / `inventory_test`).

Перевірка готовності:

```bash
docker compose -f docker-compose.test.yml ps
```

### 2. Встановити залежності

```bash
npm ci
```

### 3. Налаштувати змінні середовища

**Linux / macOS:**

```bash
export DATABASE_URL=postgresql://inventory:inventory@localhost:5433/inventory_test
export LOW_STOCK_DEFAULT_THRESHOLD=10
```

**Windows (PowerShell):**

```powershell
$env:DATABASE_URL = "postgresql://inventory:inventory@localhost:5433/inventory_test"
$env:LOW_STOCK_DEFAULT_THRESHOLD = "10"
```

Або скопіюйте `.env.test` і експортуйте значення вручну.

### 4. Застосувати схему БД (опційно)

Міграція також виконується автоматично в `beforeAll` тестів; для ручного запуску:

```bash
npm run db:migrate
```

### 5. Запустити тести

```bash
npm test
```

Окремі набори:

```bash
npm run test:integration   # HTTP (supertest, без app.listen)
npm run test:unit          # checkReorderNeeded та інші unit-тести
```

Перед кожним тестом БД очищується через `TRUNCATE ... RESTART IDENTITY CASCADE` (`tests/setup.ts`).

### Зупинити контейнер

```bash
docker compose -f docker-compose.test.yml down
```

## CI/CD (GitHub Actions)

Workflow [`.github/workflows/test.yml`](.github/workflows/test.yml) запускається на **push** і **pull_request**:

1. Сервіс **postgres:16** (`POSTGRES_PASSWORD=test`, `POSTGRES_DB=testdb`, health-check `pg_isready`).
2. **ubuntu-latest**: checkout → Node 20 → `npm ci` → `npm test`.
3. `DATABASE_URL=postgresql://postgres:test@localhost:5432/testdb`.

Після push у GitHub переконайтеся, що бейдж у шапці README вказує на правильний `owner/repo`.

## Запуск API (розробка)

```bash
export DATABASE_URL=postgresql://inventory:inventory@localhost:5433/inventory_test
npm run db:migrate
npm run dev
```

Сервер за замовчуванням: `http://localhost:3000`.

## `checkReorderNeeded` та TDD

Функція [`checkReorderNeeded(productId)`](src/services/checkReorderNeeded.ts) визначає, чи потрібне **дозамовлення** товару: порівнює поточний `quantity` з полем `reorder_threshold` у таблиці `products`.

**Правило:** `reorderNeeded = true`, якщо `quantity <= reorder_threshold`.

**Повертає:** `{ productId, reorderNeeded, currentQuantity, reorderThreshold }`.  
Якщо товар не знайдено — кидає помилку `Product {id} not found`.

### Розробка за TDD (3 коміти)

| Крок | Мета | Дія |
|------|------|-----|
| **Red** | Падаючий тест | Написати spec у `tests/unit/checkReorderNeeded.test.ts` **до** реалізації; `npm test` має падати. Шаблон: [`tests/tdd/checkReorderNeeded.red.test.ts.example`](tests/tdd/checkReorderNeeded.red.test.ts.example) |
| **Green** | Мінімальний код | Реалізувати функцію так, щоб тест пройшов (спочатку можливий хардкод, потім запит до БД). |
| **Refactor** | Якість коду | Тип `ReorderCheckResult`, один SQL-запит, явні помилки. Фінальні тести: [`tests/unit/checkReorderNeeded.test.ts`](tests/unit/checkReorderNeeded.test.ts). |

Детальний покроковий гайд з прикладами комітів: [`docs/TDD-CHECK-REORDER.md`](docs/TDD-CHECK-REORDER.md).

## Структура проєкту

```
├── .github/workflows/test.yml
├── docker-compose.test.yml
├── src/
│   ├── app.ts                 # createApp() для supertest
│   ├── controllers/
│   ├── services/
│   │   └── checkReorderNeeded.ts
│   └── db/
├── tests/
│   ├── integration/
│   ├── unit/
│   └── setup.ts
└── docs/TDD-CHECK-REORDER.md
```

## Ліцензія

Навчальний проєкт (професійна практика).
