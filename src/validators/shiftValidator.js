import { MAX_ID, validationError } from './requestValidator.js';

const fields = new Set(['nurseId', 'shiftTypeCode', 'shiftDate']);
const shiftTypes = new Set(['M', 'U', 'N']);
const daysByMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const maximumDay = month === 2 && leapYear ? 29 : daysByMonth[month - 1];
  return year >= 1 && day >= 1 && day <= maximumDay;
}

export function parseShiftBody(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError([{ field: 'body', message: 'JSON gövdesi bir nesne olmalıdır.' }]);
  }

  const details = [];
  if (Object.keys(body).some((field) => !fields.has(field))) {
    details.push({ field: 'body', message: 'JSON gövdesi tanımlanmamış veya salt okunur bir alan içeriyor.' });
  }
  const { nurseId, shiftTypeCode, shiftDate } = body;
  if (!Number.isInteger(nurseId) || nurseId < 1 || nurseId > MAX_ID) {
    details.push({ field: 'nurseId', message: 'Hemşire ID’si pozitif bir tamsayı olmalıdır.' });
  }
  if (!shiftTypes.has(shiftTypeCode)) {
    details.push({ field: 'shiftTypeCode', message: 'Vardiya türü M, U veya N olmalıdır.' });
  }
  if (!isCalendarDate(shiftDate)) {
    details.push({ field: 'shiftDate', message: 'Vardiya tarihi YYYY-MM-DD biçiminde geçerli bir takvim günü olmalıdır.' });
  }
  if (details.length) {
    throw validationError(details);
  }
  return { nurseId, shiftTypeCode, shiftDate };
}
