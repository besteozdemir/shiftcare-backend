import { MAX_ID, validationError as invalid, validateQuery } from './requestValidator.js';

export { parseId as parseNurseId, validateQuery as validateNurseQuery, requireJson as requireNurseJson } from './requestValidator.js';
const names = ['firstName', 'lastName'];
const availability = ['canWorkRegular', 'canWorkExtended', 'canWorkOnCall'];
const fields = new Set([...names, 'yearsOfService', ...availability, 'isActive']);
const statuses = new Set(['active', 'inactive', 'all']);

export function parseNurseStatus(query) {
  validateQuery(query, 'status');
  const status = query.status ?? 'active';
  if (!statuses.has(status)) {
    throw invalid([{ field: 'status', message: 'Aktiflik filtresi active, inactive veya all olmalıdır.' }]);
  }
  return status;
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
  if (!Number.isInteger(yearsOfService) || yearsOfService < 0 || yearsOfService > MAX_ID) {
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
