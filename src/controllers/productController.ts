import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as productService from '../services/productService';

const createProductSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  quantity: z.number().int().min(0),
  price: z.number().min(0),
  reorderThreshold: z.number().int().min(0).optional(),
});

const adjustSchema = z.object({
  delta: z.number().int().refine((v) => v !== 0, { message: 'delta must not be zero' }),
  reason: z.enum(['purchase', 'sale', 'loss']),
  warehouseId: z.number().int().positive().optional(),
});

export async function createProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = createProductSchema.parse(req.body);
    const product = await productService.createProduct(body);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
}

export async function adjustQuantity(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const productId = Number(req.params.id);
    if (Number.isNaN(productId)) {
      res.status(400).json({ error: 'Invalid product id' });
      return;
    }
    const body = adjustSchema.parse(req.body);
    const product = await productService.adjustProductQuantity(
      productId,
      body.delta,
      body.reason,
      body.warehouseId
    );
    res.json(product);
  } catch (err) {
    next(err);
  }
}

export async function getLowStock(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const threshold = req.query.threshold
      ? Number(req.query.threshold)
      : Number(process.env.LOW_STOCK_DEFAULT_THRESHOLD ?? 10);
    if (Number.isNaN(threshold)) {
      res.status(400).json({ error: 'Invalid threshold' });
      return;
    }
    const products = await productService.getLowStockProducts(threshold);
    res.json({ threshold, products });
  } catch (err) {
    next(err);
  }
}

export async function getMovements(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const productId = Number(req.params.id);
    if (Number.isNaN(productId)) {
      res.status(400).json({ error: 'Invalid product id' });
      return;
    }
    const product = await productService.getProductById(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const movements = await productService.getProductMovements(productId);
    res.json({ productId, movements });
  } catch (err) {
    next(err);
  }
}
