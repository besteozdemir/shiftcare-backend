export function createRequestLogger(log, knownPaths) {
  return function requestLogger(req, res, next) {
    const timestamp = new Date().toISOString();
    const path = req.path;

    res.once('finish', () => {
      // Log route templates and known paths only. Unmatched URLs may contain user data.
      const idTemplate = path.slice(0, path.lastIndexOf('/')) + '/:id';
      let endpoint = req.route?.path ?? '[unmatched]';
      if (knownPaths.has(path)) {
        endpoint = path;
      } else if (!path.endsWith('/') && knownPaths.has(idTemplate)) {
        endpoint = idTemplate;
      }
      log(JSON.stringify({ method: req.method, endpoint, timestamp, status: res.statusCode }));
    });

    next();
  };
}
