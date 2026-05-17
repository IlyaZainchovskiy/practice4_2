import { Request, Response, NextFunction } from 'express';
import * as reportService from '../services/reportService';

export async function getStockReport(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rows = await reportService.getStockReport();
    const summary = {
      totalLines: rows.length,
      totalQuantity: rows.reduce((sum, r) => sum + r.quantity, 0),
      totalValue: rows
        .reduce((sum, r) => sum + Number(r.total_value), 0)
        .toFixed(2),
    };
    res.json({ summary, warehouses: rows });
  } catch (err) {
    next(err);
  }
}
