import cors from 'cors';
import express from 'express';
import { loadConfig } from './config/env.js';
import { createHealthController } from './controllers/healthController.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import { createRequestLogger } from './middlewares/requestLogger.js';
import { createHealthRepository } from './repositories/healthRepository.js';
import { createHealthRouter, HEALTH_PATH } from './routes/healthRoutes.js';
import { createHealthService } from './services/healthService.js';

export function createApp({ config = loadConfig(), pool, log = console.log } = {}) {
  const app = express();
  const healthRepository = createHealthRepository(pool);
  const healthService = createHealthService(healthRepository);
  const getHealth = createHealthController(healthService);

  app.set('env', config.nodeEnv);
  app.disable('x-powered-by');
  app.use(createRequestLogger(log, new Set([HEALTH_PATH])));
  app.use(cors({ origin: [config.corsOrigin] }));
  app.use(express.json({ limit: '100kb' }));
  app.use(createHealthRouter(getHealth));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
