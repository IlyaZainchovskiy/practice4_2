import { pool } from '../db/pool';
import type { Transfer } from '../types';

export interface CreateTransferInput {
  productId: number;
  fromWarehouseId: number;
  toWarehouseId: number;
  quantity: number;
}

export async function createTransfer(input: CreateTransferInput): Promise<Transfer> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: fromRows } = await client.query<{ quantity: number }>(
      `SELECT quantity FROM warehouse_stock
       WHERE warehouse_id = $1 AND product_id = $2
       FOR UPDATE`,
      [input.fromWarehouseId, input.productId]
    );

    const available = fromRows[0]?.quantity ?? 0;
    if (available < input.quantity) {
      throw new Error('INSUFFICIENT_WAREHOUSE_STOCK');
    }

    const { rows: transferRows } = await client.query<Transfer>(
      `INSERT INTO transfers (product_id, from_warehouse_id, to_warehouse_id, quantity)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [input.productId, input.fromWarehouseId, input.toWarehouseId, input.quantity]
    );
    const transfer = transferRows[0];

    await client.query(
      `UPDATE warehouse_stock SET quantity = quantity - $1
       WHERE warehouse_id = $2 AND product_id = $3`,
      [input.quantity, input.fromWarehouseId, input.productId]
    );

    await client.query(
      `INSERT INTO warehouse_stock (warehouse_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (warehouse_id, product_id)
       DO UPDATE SET quantity = warehouse_stock.quantity + $3`,
      [input.toWarehouseId, input.productId, input.quantity]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, warehouse_id, quantity_delta, reason, transfer_id)
       VALUES ($1, $2, $3, 'transfer', $4)`,
      [input.productId, input.fromWarehouseId, -input.quantity, transfer.id]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, warehouse_id, quantity_delta, reason, transfer_id)
       VALUES ($1, $2, $3, 'transfer', $4)`,
      [input.productId, input.toWarehouseId, input.quantity, transfer.id]
    );

    await client.query('COMMIT');
    return transfer;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function ensureWarehouseStock(
  warehouseId: number,
  productId: number,
  quantity: number
): Promise<void> {
  await pool.query(
    `INSERT INTO warehouse_stock (warehouse_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (warehouse_id, product_id)
     DO UPDATE SET quantity = $3`,
    [warehouseId, productId, quantity]
  );
}

export async function createWarehouse(name: string): Promise<{ id: number; name: string }> {
  const { rows } = await pool.query<{ id: number; name: string }>(
    'INSERT INTO warehouses (name) VALUES ($1) RETURNING id, name',
    [name]
  );
  return rows[0];
}
