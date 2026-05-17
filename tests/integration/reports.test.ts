import request from 'supertest';
import { createApp } from '../../src/app';
import * as transferService from '../../src/services/transferService';

const app = createApp();

describe('GET /reports/stock', () => {
  it('returns aggregated stock report by warehouse', async () => {
    const product = await request(app)
      .post('/products')
      .send({ name: 'Headphones', sku: 'HP-1', quantity: 30, price: 50 })
      .expect(201);

    const wh1 = await transferService.createWarehouse('Main');
    const wh2 = await transferService.createWarehouse('Branch');

    await transferService.ensureWarehouseStock(wh1.id, product.body.id, 20);
    await transferService.ensureWarehouseStock(wh2.id, product.body.id, 10);

    const res = await request(app).get('/reports/stock').expect(200);

    expect(res.body.summary.totalLines).toBe(2);
    expect(res.body.summary.totalQuantity).toBe(30);
    expect(Number(res.body.summary.totalValue)).toBe(1500);
    expect(res.body.warehouses).toHaveLength(2);
  });

  it('returns empty report when no warehouse stock exists', async () => {
    const res = await request(app).get('/reports/stock').expect(200);

    expect(res.body.summary.totalLines).toBe(0);
    expect(res.body.warehouses).toHaveLength(0);
  });
});
