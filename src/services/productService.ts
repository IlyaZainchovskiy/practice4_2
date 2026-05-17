import { pool } from '../db/pool';
import type { AdjustReason, Product, StockMovement } from '../types';

export interface CreateProductInput {
  name: string;
  sku: string;
  quantity: number;
  price: number;
  reorderThreshold?: number;
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  const { rows } = await pool.query<Product>(
    `INSERT INTO products (name, sku, quantity, price, reorder_threshold)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      input.name,
      input.sku,
      input.quantity,
      input.price,
      input.reorderThreshold ?? 10,
    ]
  );
  return rows[0];
}

export async function getProductById(id: number): Promise<Product | null> {
  const { rows } = await pool.query<Product>(
    'SELECT * FROM products WHERE id = $1',
    [id]
  );
  return rows[0] ?? null;
}

export async function adjustProductQuantity(
  productId: number,
  delta: number,
  reason: AdjustReason,
  warehouseId?: number
): Promise<Product> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: productRows } = await client.query<Product>(
      'SELECT * FROM products WHERE id = $1 FOR UPDATE',
      [productId]
    );
    if (productRows.length === 0) {
      throw new Error('PRODUCT_NOT_FOUND');
    }

    const product = productRows[0];
    const newQuantity = product.quantity + delta;
    if (newQuantity < 0) {
      throw new Error('INSUFFICIENT_STOCK');
    }

    const { rows: updatedRows } = await client.query<Product>(
      `UPDATE products SET quantity = $1 WHERE id = $2 RETURNING *`,
      [newQuantity, productId]
    );

    if (warehouseId != null) {
      await client.query(
        `INSERT INTO warehouse_stock (warehouse_id, product_id, quantity)
         VALUES ($1, $2, GREATEST($3, 0))
         ON CONFLICT (warehouse_id, product_id)
         DO UPDATE SET quantity = warehouse_stock.quantity + $3`,
        [warehouseId, productId, delta]
      );
    }

    await client.query(
      `INSERT INTO stock_movements (product_id, warehouse_id, quantity_delta, reason)
       VALUES ($1, $2, $3, $4)`,
      [productId, warehouseId ?? null, delta, reason]
    );

    await client.query('COMMIT');
    return updatedRows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getLowStockProducts(threshold: number): Promise<Product[]> {
  const { rows } = await pool.query<Product>(
    `SELECT * FROM products WHERE quantity < $1 ORDER BY quantity ASC, id ASC`,
    [threshold]
  );
  return rows;
}

export async function getProductMovements(productId: number): Promise<StockMovement[]> {
  const { rows } = await pool.query<StockMovement>(
    `SELECT * FROM stock_movements
     WHERE product_id = $1
     ORDER BY created_at ASC, id ASC`,
    [productId]
  );
  return rows;
}
