import { pool } from '../../src/db/pool';
import { checkReorderNeeded } from '../../src/services/checkReorderNeeded';

describe('checkReorderNeeded (TDD — фінальний Green + Refactor)', () => {
  async function insertProduct(
    quantity: number,
    reorderThreshold: number
  ): Promise<number> {
    const { rows } = await pool.query<{ id: number }>(
      `INSERT INTO products (name, sku, quantity, price, reorder_threshold)
       VALUES ($1, $2, $3, 10, $4)
       RETURNING id`,
      [`Product-${quantity}`, `SKU-${quantity}-${reorderThreshold}`, quantity, reorderThreshold]
    );
    return rows[0].id;
  }

  it('returns reorderNeeded=true when quantity is below threshold', async () => {
    const id = await insertProduct(5, 10);

    const result = await checkReorderNeeded(id);

    expect(result).toEqual({
      productId: id,
      reorderNeeded: true,
      currentQuantity: 5,
      reorderThreshold: 10,
    });
  });

  it('returns reorderNeeded=true when quantity equals threshold', async () => {
    const id = await insertProduct(10, 10);

    const result = await checkReorderNeeded(id);

    expect(result.reorderNeeded).toBe(true);
  });

  it('returns reorderNeeded=false when quantity is above threshold', async () => {
    const id = await insertProduct(25, 10);

    const result = await checkReorderNeeded(id);

    expect(result.reorderNeeded).toBe(false);
    expect(result.currentQuantity).toBe(25);
  });

  it('throws when product does not exist', async () => {
    await expect(checkReorderNeeded(999999)).rejects.toThrow(
      'Product 999999 not found'
    );
  });
});
