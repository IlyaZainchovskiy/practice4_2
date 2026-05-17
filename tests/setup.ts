import { migrate } from '../src/db/migrate';
import { resetDatabase, closePool } from './helpers/db';

process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://inventory:inventory@localhost:5433/inventory_test';
process.env.LOW_STOCK_DEFAULT_THRESHOLD = '10';

beforeAll(async () => {
  await migrate();
});

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await closePool();
});
