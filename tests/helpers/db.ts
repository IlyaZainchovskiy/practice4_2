import { pool } from '../../src/db/pool';

const TABLES = [
  'stock_movements',
  'transfers',
  'warehouse_stock',
  'products',
  'warehouses',
];

export async function resetDatabase(): Promise<void> {
  await pool.query(
    `TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`
  );
}

export async function closePool(): Promise<void> {
  await pool.end();
}
