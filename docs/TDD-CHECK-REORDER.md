# TDD: `checkReorderNeeded(productId)` — покрокові git-коміти

## Крок 1 — Red (failing test)

```bash
git add tests/tdd/checkReorderNeeded.red.test.ts.example
# Перейменуйте в tests/unit/checkReorderNeeded.test.ts (лише один тест)
git commit -m "test: add failing checkReorderNeeded spec (TDD red)"
npm test -- tests/unit/checkReorderNeeded.test.ts
# Очікування: FAIL — Cannot find module або assertion error
```

Створіть тест **до** реалізації функції. Мінімальний тест:

```typescript
import { checkReorderNeeded } from '../../src/services/checkReorderNeeded';

it('returns reorderNeeded=true when stock is at or below threshold', async () => {
  const result = await checkReorderNeeded(1);
  expect(result.reorderNeeded).toBe(true);
});
```

## Крок 2 — Green (мінімальний код)

```bash
git add src/services/checkReorderNeeded.ts
git commit -m "feat: minimal checkReorderNeeded to pass test (TDD green)"
npm test
```

Мінімум для проходження (хардкод — лише для демонстрації Green):

```typescript
export async function checkReorderNeeded(productId: number) {
  return { productId, reorderNeeded: true, currentQuantity: 5, reorderThreshold: 10 };
}
```

Потім розширте тести з реальною БД (див. `tests/unit/checkReorderNeeded.test.ts`) і замініть хардкод запитом до `products`.

## Крок 3 — Refactor

```bash
git add src/services/checkReorderNeeded.ts src/types/index.ts
git commit -m "refactor: checkReorderNeeded with typed result and DB lookup"
npm test
```

Покращення:

- Тип `ReorderCheckResult`
- Один SQL-запит, явна помилка `Product not found`
- Умова `quantity <= reorder_threshold`

## Запуск усіх тестів

```bash
docker compose -f docker-compose.test.yml up -d
npm install
npm run db:migrate
npm test
```
