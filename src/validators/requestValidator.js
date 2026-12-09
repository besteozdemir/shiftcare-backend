import { HttpError } from '../middlewares/errorHandler.js';

export const MAX_ID = 2147483647;

export function validationError(details) {
  return new HttpError(400, 'VALIDATION_ERROR', 'Gönderilen bilgiler geçersiz.', details);
}

export function parseId(value) {
  const id = Number(value);
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value) || !Number.isInteger(id) || id < 1 || id > MAX_ID) {
    throw validationError([{ field: 'id', message: 'ID pozitif bir tamsayı olmalıdır.' }]);
  }
  return id;
}

export function validateQuery(query, allowedField) {
  if (Object.keys(query).some((field) => field !== allowedField)) {
    throw validationError();
  }
}

export function requireJson(req, res, next) {
  const mediaType = req.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'İstek biçimi desteklenmiyor.');
  }
  next();
}
