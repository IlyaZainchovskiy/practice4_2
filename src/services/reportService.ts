import { pool } from '../db/pool';

export interface StockReportRow {
  warehouse_id: number;
  warehouse_name: string;
  product_id: number;
  product_name: string;
  sku: string;
  quantity: number;
  total_value: string;
}

export async function getStockReport(): Promise<StockReportRow[]> {
  const { rows } = await pool.query<StockReportRow>(
    `SELECT
       w.id AS warehouse_id,
       w.name AS warehouse_name,
       p.id AS product_id,
       p.name AS product_name,
       p.sku,
       ws.quantity,
       (ws.quantity * p.price)::numeric(12, 2)::text AS total_value
     FROM warehouse_stock ws
     JOIN warehouses w ON w.id = ws.warehouse_id
     JOIN products p ON p.id = ws.product_id
     WHERE ws.quantity > 0
     ORDER BY w.name, p.name`
  );
  return rows;
}
