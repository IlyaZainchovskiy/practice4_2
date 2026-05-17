import express, { Express } from 'express';
import { createRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';

export function createApp(): Express {
  const app = express();
  app.use(express.json());
  app.use(createRouter());
  app.use(errorHandler);
  return app;
}
