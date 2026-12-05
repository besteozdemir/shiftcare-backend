import { Router } from 'express';
import { notFound } from '../middlewares/errorHandler.js';
import { requireNurseJson } from '../validators/nurseValidator.js';

export const NURSES_PATH = '/api/v1/nurses';
export const NURSE_PATH = NURSES_PATH + '/:id';

export function createNurseRouter(controller) {
  const router = Router({ caseSensitive: true, strict: true });

  router.route(NURSES_PATH)
    .head(notFound)
    .get(controller.list)
    .post(requireNurseJson, controller.create);

  router.route(NURSE_PATH)
    .head(notFound)
    .get(controller.detail)
    .put(requireNurseJson, controller.update)
    .delete(controller.remove);

  return router;
}
