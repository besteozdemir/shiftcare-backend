import { HttpError } from '../middlewares/errorHandler.js';
import { ShiftError } from '../services/shiftService.js';
import { parseId, validateQuery, validationError } from '../validators/requestValidator.js';
import { parseShiftBody } from '../validators/shiftValidator.js';

function requestedId(req) {
  validateQuery(req.query);
  return parseId(req.params.id);
}

async function resultOf(operation) {
  try {
    return await operation;
  } catch (error) {
    if (error instanceof ShiftError) {
      const status = error.code === 'SHIFT_NOT_FOUND' || error.code === 'NURSE_NOT_FOUND' ? 404 : 409;
      throw new HttpError(status, error.code, error.message);
    }
    throw error;
  }
}

export function createShiftController(service, path) {
  return {
    async create(req, res) {
      validateQuery(req.query);
      const assignment = await resultOf(service.create(parseShiftBody(req.body)));
      res.status(201).location(path + '/' + assignment.id).json({ data: assignment });
    },

    async list(req, res) {
      validateQuery(req.query);
      res.json({ data: await service.list() });
    },

    async detail(req, res) {
      res.json({ data: await resultOf(service.findById(requestedId(req))) });
    },

    async update(req, res) {
      const id = requestedId(req);
      res.json({ data: await resultOf(service.update(id, parseShiftBody(req.body))) });
    },

    async remove(req, res) {
      const id = requestedId(req);
      if (Number(req.get('Content-Length')) > 0 || req.get('Transfer-Encoding')) {
        throw validationError([{ field: 'body', message: 'Silme isteği gövde içermemelidir.' }]);
      }
      await resultOf(service.remove(id));
      res.status(204).end();
    },

    async listTypes(req, res) {
      validateQuery(req.query);
      res.json({ data: await service.listTypes() });
    },
  };
}
