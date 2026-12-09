import { HttpError } from '../middlewares/errorHandler.js';

export function validateHealthQuery(req, res, next) {
  if (Object.keys(req.query).length > 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Bu uç sorgu parametresi kabul etmez.');
  }

  next();
}
