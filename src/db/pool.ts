import { Pool } from 'pg';

const connectionString =
  process.env.DATABASE_URL ??
  'postgresql://inventory:inventory@localhost:5433/inventory_test';

export const pool = new Pool({ connectionString });
