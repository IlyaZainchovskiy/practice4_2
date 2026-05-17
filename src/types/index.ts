export type AdjustReason = 'purchase' | 'sale' | 'loss';

export interface Product {
  id: number;
  name: string;
  sku: string;
  quantity: number;
  price: string;
  reorder_threshold: number;
  created_at: Date;
}

export interface StockMovement {
  id: number;
  product_id: number;
  warehouse_id: number | null;
  quantity_delta: number;
  reason: string;
  transfer_id: number | null;
  created_at: Date;
}

export interface Transfer {
  id: number;
  product_id: number;
  from_warehouse_id: number;
  to_warehouse_id: number;
  quantity: number;
  created_at: Date;
}

export interface ReorderCheckResult {
  productId: number;
  reorderNeeded: boolean;
  currentQuantity: number;
  reorderThreshold: number;
}
