import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config/env.js';
import { errorHandler } from '../../src/middlewares/errorHandler.js';

const testConfig = loadConfig({ NODE_ENV: 'test' });
const healthPath = '/api/v1/health';

async function serve(t, app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  return (path, options) => fetch(baseUrl + path, options);
}

function createTestApp(options = {}) {
  return createApp({ config: testConfig, log: () => {}, ...options });
}

test('API-T01: health returns 200 when the bounded SELECT 1 succeeds', async (t) => {
  const queries = [];
  const pool = { async query(options) { queries.push(options); } };
  const request = await serve(t, createTestApp({ pool }));

  const response = await request(healthPath);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { data: { status: 'ok', database: 'up' } });
  assert.deepEqual(queries, [{ text: 'SELECT 1', query_timeout: 1000 }]);
});

test('API-T01: health returns 503 without a configured database', async (t) => {
  const request = await serve(t, createTestApp());

  const response = await request(healthPath);

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: { code: 'SERVICE_UNAVAILABLE', message: 'Servis şu anda kullanılamıyor.' },
  });
});

test('API-T01: health masks database failures and recovers on a later request', async (t) => {
  let available = false;
  const pool = {
    async query() {
      if (!available) {
        throw new Error('simulated internal PostgreSQL diagnostic');
      }
    },
  };
  const request = await serve(t, createTestApp({ pool }));

  const failure = await request(healthPath);
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), {
    error: { code: 'SERVICE_UNAVAILABLE', message: 'Servis şu anda kullanılamıyor.' },
  });

  available = true;
  const recovered = await request(healthPath);
  assert.equal(recovered.status, 200);
  await recovered.json();
});

test('health rejects unknown query parameters before accessing the pool', async (t) => {
  const pool = { query: t.mock.fn() };
  const request = await serve(t, createTestApp({ pool }));

  const response = await request(healthPath + '?extra=sample');

  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'VALIDATION_ERROR');
  assert.equal(pool.query.mock.callCount(), 0);
});

test('API-T20: unknown routes and methods return 404', async (t) => {
  const request = await serve(t, createTestApp());

  const missing = await request('/api/v1/missing');
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'ROUTE_NOT_FOUND');

  const wrongMethod = await request(healthPath, { method: 'POST' });
  assert.equal(wrongMethod.status, 404);
  assert.equal((await wrongMethod.json()).error.code, 'ROUTE_NOT_FOUND');

  const head = await request(healthPath, { method: 'HEAD' });
  assert.equal(head.status, 404);
  assert.equal(await head.text(), '');
});

test('CORS exposes responses to the configured web origin', async (t) => {
  const request = await serve(t, createTestApp());

  const local = await request(healthPath, { headers: { origin: testConfig.corsOrigin } });
  assert.equal(local.headers.get('access-control-allow-origin'), testConfig.corsOrigin);
  await local.json();

  const external = await request(healthPath, { headers: { origin: 'http://example.invalid' } });
  assert.equal(external.headers.get('access-control-allow-origin'), null);
  await external.json();

  const preflight = await request(healthPath, {
    method: 'OPTIONS',
    headers: { origin: testConfig.corsOrigin, 'access-control-request-method': 'GET' },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), testConfig.corsOrigin);
});

test('API-T21: malformed and oversized JSON produce standard errors', async (t) => {
  const request = await serve(t, createTestApp());
  const options = { method: 'POST', headers: { 'content-type': 'application/json' } };

  const invalid = await request(healthPath, { ...options, body: '{"marker":' });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, 'INVALID_JSON');

  const large = await request(healthPath, { ...options, body: JSON.stringify('a'.repeat(102400)) });
  assert.equal(large.status, 413);
  assert.equal((await large.json()).error.code, 'PAYLOAD_TOO_LARGE');
});

test('API-T23: logger records the final status without query, body or unknown path values', async (t) => {
  const entries = [];
  const pool = { async query() {} };
  const request = await serve(t, createTestApp({ pool, log: (line) => entries.push(JSON.parse(line)) }));

  await (await request(healthPath)).json();
  await (await request(healthPath + '?parameter=private-query-marker')).json();
  await (await request('/api/v1/private-path-marker')).json();
  await (await request(healthPath, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"private-body-marker":',
  })).json();

  assert.deepEqual(entries.map(({ method, endpoint, status }) => [method, endpoint, status]), [
    ['GET', healthPath, 200],
    ['GET', healthPath, 400],
    ['GET', '[unmatched]', 404],
    ['POST', healthPath, 400],
  ]);
  for (const entry of entries) {
    assert.deepEqual(Object.keys(entry).sort(), ['endpoint', 'method', 'status', 'timestamp']);
    assert.equal(new Date(entry.timestamp).toISOString(), entry.timestamp);
  }
});

test('unexpected errors return a generic 500 envelope', async (t) => {
  const app = express();
  app.get('/test-error', () => { throw new Error('private diagnostic'); });
  app.use(errorHandler);
  const request = await serve(t, app);

  const response = await request('/test-error');

  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    error: { code: 'INTERNAL_ERROR', message: 'Beklenmeyen bir sunucu hatası oluştu.' },
  });
});
