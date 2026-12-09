import { HttpError } from '../middlewares/errorHandler.js';

export function createHealthController(service) {
  return async function getHealth(req, res) {
    const status = await service.getStatus();

    if (!status) {
      throw new HttpError(503, 'SERVICE_UNAVAILABLE', 'Servis şu anda kullanılamıyor.');
    }

    res.status(200).json({ data: status });
  };
}
