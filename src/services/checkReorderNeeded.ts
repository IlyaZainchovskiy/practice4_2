import { pool } from '../db/pool';
import type { ReorderCheckResult } from '../types';

/**
 * Перевіряє, чи потрібне дозамовлення товару (quantity <= reorder_threshold).
 */
export async function checkReorderNeeded(
  productId: number
): Promise<ReorderCheckResult> {
  const { rows } = await pool.query<{
    id: number;
    quantity: number;
    reorder_threshold: number;
  }>(
    `SELECT id, quantity, reorder_threshold
     FROM products
     WHERE id = $1`,
    [productId]
  );

  if (rows.length === 0) {
    throw new Error(`Product ${productId} not found`);
  }

  const product = rows[0];
  const reorderNeeded = product.quantity <= product.reorder_threshold;

  return {
    productId: product.id,
    reorderNeeded,
    currentQuantity: product.quantity,
    reorderThreshold: product.reorder_threshold,
  };
}
