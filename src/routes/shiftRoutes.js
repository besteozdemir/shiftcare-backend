import { Router } from 'express';
import { notFound } from '../middlewares/errorHandler.js';
import { parseJsonBody } from '../middlewares/jsonBodyParser.js';
import { requireJson } from '../validators/requestValidator.js';

export const SHIFTS_PATH = '/api/v1/shifts';
export const SHIFT_PATH = SHIFTS_PATH + '/:id';
export const SHIFT_TYPES_PATH = '/api/v1/shift-types';

export function createShiftRouter(controller) {
  const router = Router({ caseSensitive: true, strict: true });

  router.route(SHIFTS_PATH)
    .head(notFound)
    .get(controller.list)
    .post(requireJson, parseJsonBody, controller.create);

  router.route(SHIFT_PATH)
    .head(notFound)
    .get(controller.detail)
    .put(requireJson, parseJsonBody, controller.update)
    .delete(controller.remove);

  router.route(SHIFT_TYPES_PATH)
    .head(notFound)
    .get(controller.listTypes);

  return router;
}
