import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as transferService from '../services/transferService';

const transferSchema = z.object({
  productId: z.number().int().positive(),
  fromWarehouseId: z.number().int().positive(),
  toWarehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

export async function createTransfer(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = transferSchema.parse(req.body);
    if (body.fromWarehouseId === body.toWarehouseId) {
      res.status(400).json({ error: 'Source and destination warehouses must differ' });
      return;
    }
    const transfer = await transferService.createTransfer(body);
    res.status(201).json(transfer);
  } catch (err) {
    next(err);
  }
}
