import { HttpError } from '../middlewares/errorHandler.js';
import { parseNurseBody, parseNurseId, parseNurseStatus, validateNurseQuery } from '../validators/nurseValidator.js';

function requestedId(req) {
  validateNurseQuery(req.query);
  return parseNurseId(req.params.id);
}

function requireNurse(result) {
  if (!result) {
    throw new HttpError(404, 'NURSE_NOT_FOUND', 'Hemşire bulunamadı.');
  }
  return result;
}

export function createNurseController(service, path) {
  return {
    async create(req, res) {
      validateNurseQuery(req.query);
      const nurse = await service.create(parseNurseBody(req.body));
      res.status(201).location(path + '/' + nurse.id).json({ data: nurse });
    },

    async list(req, res) {
      const nurses = await service.list(parseNurseStatus(req.query));
      res.json({ data: nurses });
    },

    async detail(req, res) {
      const nurse = requireNurse(await service.findById(requestedId(req)));
      res.json({ data: nurse });
    },

    async update(req, res) {
      const id = requestedId(req);
      const nurse = requireNurse(await service.update(id, parseNurseBody(req.body, true)));
      res.json({ data: nurse });
    },

    async remove(req, res) {
      const id = requestedId(req);
      if (Number(req.get('Content-Length')) > 0 || req.get('Transfer-Encoding')) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Silme isteği gövde içermemelidir.');
      }
      const result = requireNurse(await service.remove(id));
      if (result.action === 'deleted') {
        return res.status(204).end();
      }
      res.json({ data: result });
    },
  };
}
