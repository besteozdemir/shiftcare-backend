import { Router } from 'express';
import { notFound } from '../middlewares/errorHandler.js';
import { validateHealthQuery } from '../validators/healthValidator.js';

export const HEALTH_PATH = '/api/v1/health';

export function createHealthRouter(getHealth) {
  const router = Router({ caseSensitive: true, strict: true });

  router.route(HEALTH_PATH)
    .head(notFound)
    .get(validateHealthQuery, getHealth);

  return router;
}
