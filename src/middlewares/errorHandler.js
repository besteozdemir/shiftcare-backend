export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function notFound(req, res, next) {
  next(new HttpError(404, 'ROUTE_NOT_FOUND', 'İstenen uç bulunamadı.'));
}

const parserErrors = new Map([
  ['entity.parse.failed', new HttpError(400, 'INVALID_JSON', 'JSON gövdesi geçersiz.')],
  ['entity.too.large', new HttpError(413, 'PAYLOAD_TOO_LARGE', 'İstek gövdesi çok büyük.')],
  ['charset.unsupported', new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'İstek biçimi desteklenmiyor.')],
  ['encoding.unsupported', new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'İstek biçimi desteklenmiyor.')],
]);

const internalError = new HttpError(500, 'INTERNAL_ERROR', 'Beklenmeyen bir sunucu hatası oluştu.');
const invalidPath = new HttpError(400, 'VALIDATION_ERROR', 'Gönderilen bilgiler geçersiz.');

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const isInvalidPath = error instanceof URIError && error.status === 400;
  const publicError = error instanceof HttpError
    ? error
    : parserErrors.get(error?.type) ?? (isInvalidPath ? invalidPath : internalError);
  const { status, code, message, details } = publicError;

  res.status(status).json({ error: { code, message, details } });
}
