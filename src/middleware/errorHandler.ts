import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Validation failed', details: err.flatten() });
    return;
  }

  if (err instanceof Error) {
    switch (err.message) {
      case 'PRODUCT_NOT_FOUND':
        res.status(404).json({ error: 'Product not found' });
        return;
      case 'INSUFFICIENT_STOCK':
        res.status(409).json({ error: 'Insufficient stock for adjustment' });
        return;
      case 'INSUFFICIENT_WAREHOUSE_STOCK':
        res.status(409).json({ error: 'Insufficient stock in source warehouse' });
        return;
    }

    if ((err as { code?: string }).code === '23505') {
      res.status(409).json({ error: 'Duplicate SKU' });
      return;
    }
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
