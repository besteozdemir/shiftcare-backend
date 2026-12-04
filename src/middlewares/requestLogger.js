export function createRequestLogger(log, knownPaths) {
  return function requestLogger(req, res, next) {
    const timestamp = new Date().toISOString();
    const path = req.path;

    res.once('finish', () => {
      // Log route templates and known paths only. Unmatched URLs may contain user data.
      const endpoint = req.route?.path ?? (knownPaths.has(path) ? path : '[unmatched]');
      log(JSON.stringify({ method: req.method, endpoint, timestamp, status: res.statusCode }));
    });

    next();
  };
}
