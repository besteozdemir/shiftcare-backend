import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Pool } from 'pg';
import { getTarget, verifyTarget } from '../../database/target.js';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config/env.js';

const path = '/api/v1/nurses';
const fixture = {
  firstName: 'Fixture',
  lastName: "Sentetik O'\u00c7",
  yearsOfService: 4,
  canWorkRegular: true,
  canWorkExtended: false,
  canWorkOnCall: true,
};
const insertShift = 'INSERT INTO public.shift_assignments (nurse_id, shift_type_code, shift_date) VALUES ($1, $2, $3)';
let pool;
let server;
let address;
const logs = [];

before(async () => {
  const target = getTarget('test-app');
  pool = new Pool({ ...target.connection, statement_timeout: 10000 });
  try {
    await verifyTarget(pool, target);
  } catch (error) {
    if (error.code) {
      throw new Error('Test PostgreSQL bağlantısı doğrulanamadı. Hata kodu: ' + error.code);
    }
    throw error;
  }

  server = createApp({ config: loadConfig({ NODE_ENV: 'test' }), pool, log: (entry) => logs.push(JSON.parse(entry)) })
    .listen(0, '127.0.0.1');
  await once(server, 'listening');
  address = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool?.end();
});

function testRequests(t) {
  const created = new Set();
  t.after(async () => {
    if (created.size) {
      const ids = [...created];
      await pool.query('DELETE FROM public.shift_assignments WHERE nurse_id = ANY($1::int[])', [ids]);
      await pool.query('DELETE FROM public.nurses WHERE id = ANY($1::int[])', [ids]);
    }
  });

  return async (method, url = path, { body, raw, headers } = {}) => {
    const response = await fetch(address + url, {
      method,
      headers: headers ?? (body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: AbortSignal.timeout(8000),
    });
    const text = await response.text();
    const result = text ? JSON.parse(text) : undefined;
    if (method === 'POST' && response.status === 201) {
      created.add(result.data.id);
    }
    return { status: response.status, headers: response.headers, result, text };
  };
}

async function createNurse(request, overrides) {
  const response = await request('POST', path, { body: { ...fixture, ...overrides } });
  assert.equal(response.status, 201);
  const { data } = response.result;
  assert.ok(Number.isInteger(data.id) && data.id > 0);
  assert.equal(response.headers.get('location'), path + '/' + data.id);
  return data;
}

function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.result.error.code, code);
  assert.equal(typeof response.result.error.message, 'string');
}

test('API-T03 and API-T04: persists camelCase DTOs and lists ordered active/inactive/all records', async (t) => {
  const request = testRequests(t);
  const baseline = await request('GET', path + '?status=all');
  assert.equal(baseline.status, 200);
  const active = await createNurse(request, { firstName: '  Fixture  ' });
  const inactive = await createNurse(request, { isActive: false });
  assert.deepEqual(active, {
    id: active.id, ...fixture, isActive: true, createdAt: active.createdAt, updatedAt: active.updatedAt,
  });
  assert.equal(new Date(active.createdAt).toISOString(), active.createdAt);
  assert.equal(new Date(active.updatedAt).toISOString(), active.updatedAt);
  assert.notEqual(active.id, inactive.id);

  const all = [...baseline.result.data, active, inactive].sort((a, b) => a.id - b.id);
  for (const [suffix, expected] of [
    ['', all.filter(({ isActive }) => isActive)],
    ['?status=active', all.filter(({ isActive }) => isActive)],
    ['?status=inactive', all.filter(({ isActive }) => !isActive)],
    ['?status=all', all],
  ]) {
    const response = await request('GET', path + suffix);
    assert.equal(response.status, 200);
    assert.deepEqual(response.result, { data: expected });
  }

  const detail = await request('GET', path + '/' + inactive.id);
  assert.equal(detail.status, 200);
  assert.deepEqual(detail.result, { data: inactive });
});

test('API-T06, API-T20 and API-T21: request errors preserve the database and standard envelopes', async (t) => {
  const request = testRequests(t);
  const nurse = await createNurse(request);
  const baseline = await request('GET', path + '?status=all');
  const url = path + '/' + nurse.id;

  for (const body of [
    {}, [], null, 'not an object',
    { ...fixture, firstName: 'x'.repeat(101) }, { ...fixture, lastName: '  ' },
    { ...fixture, yearsOfService: -1 }, { ...fixture, yearsOfService: 1.5 },
    { ...fixture, canWorkExtended: 'false' }, { ...fixture, role: 'head' },
    { ...fixture, updatedAt: '2030-01-01' }, { ...fixture, isActive: null },
  ]) {
    expectError(await request('POST', path, { body }), 400, 'VALIDATION_ERROR');
  }
  expectError(await request('PUT', url, { body: { ...fixture, firstName: 'Changed' } }), 400, 'VALIDATION_ERROR');
  expectError(await request('POST', path, { body: fixture, headers: { 'Content-Type': 'text/plain' } }), 415, 'UNSUPPORTED_MEDIA_TYPE');
  expectError(await request('PUT', url, { raw: '{"sample":', headers: { 'Content-Type': 'application/json' } }), 400, 'INVALID_JSON');
  expectError(await request('POST', path, { body: { ...fixture, firstName: 'x'.repeat(103000) } }), 413, 'PAYLOAD_TOO_LARGE');
  expectError(await request('DELETE', url, { body: { sample: true } }), 400, 'VALIDATION_ERROR');
  expectError(await request('PATCH', url, { body: fixture }), 404, 'ROUTE_NOT_FOUND');

  for (const query of ['?status=', '?status=other', '?status=active&status=all', '?limit=1']) {
    expectError(await request('GET', path + query), 400, 'VALIDATION_ERROR');
  }
  expectError(await request('GET', url + '?status=all'), 400, 'VALIDATION_ERROR');
  expectError(await request('PUT', url + '?x=1', { body: { ...fixture, isActive: true } }), 400, 'VALIDATION_ERROR');
  for (const id of ['0', '-1', '2147483648', 'abc', '%C0']) {
    expectError(await request('GET', path + '/' + id), 400, 'VALIDATION_ERROR');
  }

  assert.deepEqual((await request('GET', url)).result, { data: nurse });
  assert.deepEqual((await request('GET', path + '?status=all')).result, baseline.result);
  assert.ok(logs.some(({ method, endpoint, status }) => method === 'PUT' && endpoint === path + '/:id' && status === 400));
  assert.ok(!JSON.stringify(logs).includes('Changed'));
});

test('API-T05, API-T18 and API-T19: updates and deactivates a referenced nurse without changing assignments', async (t) => {
  const request = testRequests(t);
  const nurse = await createNurse(request);
  const url = path + '/' + nurse.id;
  await pool.query(insertShift, [nurse.id, 'N', '2027-01-03']);
  const assignment = (await pool.query('SELECT * FROM public.shift_assignments WHERE nurse_id = $1', [nurse.id])).rows;

  const body = { ...fixture, firstName: 'Updated Fixture', yearsOfService: 5, canWorkOnCall: false, isActive: true };
  const changed = await request('PUT', url, { body });
  assert.equal(changed.status, 200);
  assert.deepEqual(changed.result.data, {
    ...body, id: nurse.id, createdAt: nurse.createdAt, updatedAt: changed.result.data.updatedAt,
  });
  assert.ok(Date.parse(changed.result.data.updatedAt) > Date.parse(nurse.updatedAt));
  assert.deepEqual((await request('GET', url)).result, changed.result);

  const deactivated = await request('DELETE', url);
  assert.equal(deactivated.status, 200);
  assert.deepEqual(deactivated.result, { data: { id: nurse.id, isActive: false, action: 'deactivated' } });
  const inactive = (await request('GET', url)).result.data;
  assert.equal(inactive.isActive, false);
  assert.ok(!(await request('GET')).result.data.some(({ id }) => id === nurse.id));
  assert.deepEqual((await request('DELETE', url)).result, deactivated.result);
  assert.deepEqual((await request('GET', url)).result.data, inactive);

  const reactivated = await request('PUT', url, { body });
  assert.equal(reactivated.status, 200);
  assert.equal(reactivated.result.data.isActive, true);
  assert.ok((await request('GET')).result.data.some(({ id }) => id === nurse.id));
  assert.deepEqual((await pool.query('SELECT * FROM public.shift_assignments WHERE nurse_id = $1', [nurse.id])).rows, assignment);
});

test('API-T07 and API-T20: physically deletes unreferenced active and inactive records', async (t) => {
  const request = testRequests(t);
  for (const isActive of [true, false]) {
    const nurse = await createNurse(request, { isActive });
    const url = path + '/' + nurse.id;
    const deleted = await request('DELETE', url);
    assert.equal(deleted.status, 204);
    assert.equal(deleted.text, '');
    expectError(await request('GET', url), 404, 'NURSE_NOT_FOUND');
    expectError(await request('PUT', url, { body: { ...fixture, isActive } }), 404, 'NURSE_NOT_FOUND');
    expectError(await request('DELETE', url), 404, 'NURSE_NOT_FOUND');
  }
});

test('an assignment committed while DELETE waits on the nurse lock triggers deactivation', async (t) => {
  const request = testRequests(t);
  const nurse = await createNurse(request);
  const client = await pool.connect();
  let pending;

  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM public.nurses WHERE id = $1 FOR UPDATE', [nurse.id]);
    pending = request('DELETE', path + '/' + nurse.id);
    pending.catch(() => {});

    const deadline = Date.now() + 4000;
    let waiting = false;
    do {
      const { rows: [row] } = await pool.query(
        'SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND usename = current_user'
        + ' AND $1 = ANY(pg_blocking_pids(pid))) AS waiting',
        [client.processID],
      );
      waiting = row.waiting;
      if (!waiting) await delay(25);
    } while (!waiting && Date.now() < deadline);
    assert.ok(waiting, 'DELETE should wait on the write lock');
    await client.query(insertShift, [nurse.id, 'M', '2027-01-04']);
    await client.query('COMMIT');
  } finally {
    await client.query('ROLLBACK').finally(() => client.release());
    await pending?.catch(() => {});
  }
  const response = await pending;
  assert.equal(response.status, 200);
  assert.deepEqual(response.result, { data: { id: nurse.id, isActive: false, action: 'deactivated' } });
  const { rows } = await pool.query('SELECT id FROM public.shift_assignments WHERE nurse_id = $1', [nurse.id]);
  assert.equal(rows.length, 1);
});
