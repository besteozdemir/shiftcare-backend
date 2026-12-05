import { HttpError } from '../middlewares/errorHandler.js';

const maxInt = 2147483647;
const names = ['firstName', 'lastName'];
const availability = ['canWorkRegular', 'canWorkExtended', 'canWorkOnCall'];
const fields = new Set([...names, 'yearsOfService', ...availability, 'isActive']);
const statuses = new Set(['active', 'inactive', 'all']);

function invalid(details) {
  return new HttpError(400, 'VALIDATION_ERROR', 'Gönderilen bilgiler geçersiz.', details);
}

export function parseNurseId(value) {
  const id = Number(value);
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value) || !Number.isInteger(id) || id < 1 || id > maxInt) {
    throw invalid([{ field: 'id', message: 'ID pozitif bir tamsayı olmalıdır.' }]);
  }
  return id;
}

export function validateNurseQuery(query, allowedField) {
  if (Object.keys(query).some((field) => field !== allowedField)) {
    throw invalid();
  }
}

export function parseNurseStatus(query) {
  validateNurseQuery(query, 'status');
  const status = query.status ?? 'active';
  if (!statuses.has(status)) {
    throw invalid([{ field: 'status', message: 'Aktiflik filtresi active, inactive veya all olmalıdır.' }]);
  }
  return status;
}

export function requireNurseJson(req, res, next) {
  const mediaType = req.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'İstek biçimi desteklenmiyor.');
  }
  next();
}

export function parseNurseBody(body, isUpdate = false) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw invalid([{ field: 'body', message: 'JSON gövdesi bir nesne olmalıdır.' }]);
  }

  const details = [];
  if (Object.keys(body).some((field) => !fields.has(field))) {
    details.push({ field: 'body', message: 'JSON gövdesi tanımlanmamış veya salt okunur bir alan içeriyor.' });
  }
  const nurse = {};
  for (const field of names) {
    const value = typeof body[field] === 'string' ? body[field].trim() : '';
    if (!value || !value.isWellFormed() || value.includes('\0') || [...value].length > 100) {
      details.push({ field, message: '1 ile 100 karakter arasında geçerli bir metin olmalıdır.' });
    }
    nurse[field] = value;
  }

  const yearsOfService = body.yearsOfService;
  if (!Number.isInteger(yearsOfService) || yearsOfService < 0 || yearsOfService > maxInt) {
    details.push({ field: 'yearsOfService', message: 'Hizmet yılı 0 ile 2147483647 arasında bir tamsayı olmalıdır.' });
  }
  nurse.yearsOfService = yearsOfService;

  const booleanFields = isUpdate || Object.hasOwn(body, 'isActive') ? [...availability, 'isActive'] : availability;
  for (const field of booleanFields) {
    if (typeof body[field] !== 'boolean') {
      details.push({ field, message: 'true veya false olmalıdır.' });
    }
    nurse[field] = body[field];
  }

  if (details.length) {
    throw invalid(details);
  }
  return nurse;
}
