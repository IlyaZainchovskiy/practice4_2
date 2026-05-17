import { Router } from 'express';
import * as productController from '../controllers/productController';
import * as transferController from '../controllers/transferController';
import * as reportController from '../controllers/reportController';

export function createRouter(): Router {
  const router = Router();

  router.post('/products', productController.createProduct);
  router.get('/products/low-stock', productController.getLowStock);
  router.post('/products/:id/adjust', productController.adjustQuantity);
  router.get('/products/:id/movements', productController.getMovements);

  router.post('/transfers', transferController.createTransfer);

  router.get('/reports/stock', reportController.getStockReport);

  return router;
}
