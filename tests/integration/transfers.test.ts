import request from 'supertest';
import { createApp } from '../../src/app';
import { pool } from '../../src/db/pool';
import * as transferService from '../../src/services/transferService';

const app = createApp();

async function seedWarehouse(name: string): Promise<number> {
  const wh = await transferService.createWarehouse(name);
  return wh.id;
}

describe('POST /transfers', () => {
  it('transfers stock between warehouses', async () => {
    const product = await request(app)
      .post('/products')
      .send({ name: 'Tablet', sku: 'TAB-1', quantity: 100, price: 300 })
      .expect(201);

    const whA = await seedWarehouse('Warehouse A');
    const whB = await seedWarehouse('Warehouse B');

    await transferService.ensureWarehouseStock(whA, product.body.id, 60);
    await transferService.ensureWarehouseStock(whB, product.body.id, 40);

    const res = await request(app)
      .post('/transfers')
      .send({
        productId: product.body.id,
        fromWarehouseId: whA,
        toWarehouseId: whB,
        quantity: 15,
      })
      .expect(201);

    expect(res.body.quantity).toBe(15);

    const { rows: stock } = await pool.query(
      `SELECT warehouse_id, quantity FROM warehouse_stock
       WHERE product_id = $1 ORDER BY warehouse_id`,
      [product.body.id]
    );
    expect(stock.find((s) => s.warehouse_id === whA)?.quantity).toBe(45);
    expect(stock.find((s) => s.warehouse_id === whB)?.quantity).toBe(55);
  });

  it('returns 409 when source warehouse has insufficient stock', async () => {
    const product = await request(app)
      .post('/products')
      .send({ name: 'Phone', sku: 'PH-1', quantity: 10, price: 500 })
      .expect(201);

    const whA = await seedWarehouse('WH-A');
    const whB = await seedWarehouse('WH-B');
    await transferService.ensureWarehouseStock(whA, product.body.id, 2);

    const res = await request(app)
      .post('/transfers')
      .send({
        productId: product.body.id,
        fromWarehouseId: whA,
        toWarehouseId: whB,
        quantity: 5,
      })
      .expect(409);

    expect(res.body.error).toBe('Insufficient stock in source warehouse');
  });
});
