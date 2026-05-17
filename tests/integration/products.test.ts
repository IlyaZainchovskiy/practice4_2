import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('POST /products', () => {
  it('creates a product with valid payload', async () => {
    const res = await request(app)
      .post('/products')
      .send({
        name: 'Laptop',
        sku: 'SKU-001',
        quantity: 50,
        price: 999.99,
        reorderThreshold: 15,
      })
      .expect(201);

    expect(res.body).toMatchObject({
      name: 'Laptop',
      sku: 'SKU-001',
      quantity: 50,
      reorder_threshold: 15,
    });
    expect(res.body.id).toBeDefined();
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await request(app)
      .post('/products')
      .send({ name: 'Incomplete' })
      .expect(400);

    expect(res.body.error).toBe('Validation failed');
  });

  it('returns 409 for duplicate SKU', async () => {
    await request(app)
      .post('/products')
      .send({ name: 'A', sku: 'DUP-1', quantity: 1, price: 10 })
      .expect(201);

    const res = await request(app)
      .post('/products')
      .send({ name: 'B', sku: 'DUP-1', quantity: 2, price: 20 })
      .expect(409);

    expect(res.body.error).toBe('Duplicate SKU');
  });
});

describe('POST /products/:id/adjust', () => {
  it('increases quantity on purchase', async () => {
    const created = await request(app)
      .post('/products')
      .send({ name: 'Mouse', sku: 'M-1', quantity: 10, price: 25 })
      .expect(201);

    const res = await request(app)
      .post(`/products/${created.body.id}/adjust`)
      .send({ delta: 5, reason: 'purchase' })
      .expect(200);

    expect(res.body.quantity).toBe(15);
  });

  it('decreases quantity on sale', async () => {
    const created = await request(app)
      .post('/products')
      .send({ name: 'Keyboard', sku: 'K-1', quantity: 20, price: 80 })
      .expect(201);

    const res = await request(app)
      .post(`/products/${created.body.id}/adjust`)
      .send({ delta: -7, reason: 'sale' })
      .expect(200);

    expect(res.body.quantity).toBe(13);
  });

  it('records loss adjustment', async () => {
    const created = await request(app)
      .post('/products')
      .send({ name: 'Cable', sku: 'C-1', quantity: 8, price: 5 })
      .expect(201);

    const res = await request(app)
      .post(`/products/${created.body.id}/adjust`)
      .send({ delta: -3, reason: 'loss' })
      .expect(200);

    expect(res.body.quantity).toBe(5);
  });

  it('returns 404 for unknown product', async () => {
    const res = await request(app)
      .post('/products/99999/adjust')
      .send({ delta: 1, reason: 'purchase' })
      .expect(404);

    expect(res.body.error).toBe('Product not found');
  });

  it('returns 409 when adjustment would make quantity negative', async () => {
    const created = await request(app)
      .post('/products')
      .send({ name: 'Pen', sku: 'P-1', quantity: 2, price: 1 })
      .expect(201);

    const res = await request(app)
      .post(`/products/${created.body.id}/adjust`)
      .send({ delta: -10, reason: 'sale' })
      .expect(409);

    expect(res.body.error).toBe('Insufficient stock for adjustment');
  });
});

describe('GET /products/low-stock', () => {
  it('returns products below threshold', async () => {
    await request(app)
      .post('/products')
      .send({ name: 'Low A', sku: 'LOW-A', quantity: 3, price: 10 })
      .expect(201);
    await request(app)
      .post('/products')
      .send({ name: 'OK B', sku: 'OK-B', quantity: 50, price: 10 })
      .expect(201);

    const res = await request(app)
      .get('/products/low-stock')
      .query({ threshold: 10 })
      .expect(200);

    expect(res.body.threshold).toBe(10);
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0].sku).toBe('LOW-A');
  });

  it('returns empty list when all products are above threshold', async () => {
    await request(app)
      .post('/products')
      .send({ name: 'High', sku: 'HIGH-1', quantity: 100, price: 5 })
      .expect(201);

    const res = await request(app)
      .get('/products/low-stock')
      .query({ threshold: 5 })
      .expect(200);

    expect(res.body.products).toHaveLength(0);
  });
});

describe('GET /products/:id/movements', () => {
  it('returns movement history for a product', async () => {
    const created = await request(app)
      .post('/products')
      .send({ name: 'Monitor', sku: 'MON-1', quantity: 10, price: 200 })
      .expect(201);

    await request(app)
      .post(`/products/${created.body.id}/adjust`)
      .send({ delta: 5, reason: 'purchase' })
      .expect(200);

    await request(app)
      .post(`/products/${created.body.id}/adjust`)
      .send({ delta: -2, reason: 'sale' })
      .expect(200);

    const res = await request(app)
      .get(`/products/${created.body.id}/movements`)
      .expect(200);

    expect(res.body.productId).toBe(created.body.id);
    expect(res.body.movements).toHaveLength(2);
    expect(res.body.movements[0].reason).toBe('purchase');
    expect(res.body.movements[1].reason).toBe('sale');
  });

  it('returns 404 when product does not exist', async () => {
    await request(app).get('/products/88888/movements').expect(404);
  });
});
