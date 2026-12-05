import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Pool } from 'pg';
import { getTarget, verifyTarget } from '../../database/target.js';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config/env.js';

const shifts = '/api/v1/shifts';
const types = '/api/v1/shift-types';
const nurses = '/api/v1/nurses';
const nurseData = {
  firstName: 'Shift Fixture', lastName: 'Sentetik', yearsOfService: 0,
  canWorkRegular: true, canWorkExtended: true, canWorkOnCall: true, isActive: true,
};
const expectedTypes = [
  { code: 'M', name: 'Normal mesai', startTime: '08:00', endTime: '17:00', durationHours: 9, endsNextDay: false },
  { code: 'U', name: 'Uzun mesai', startTime: '08:00', endTime: '21:00', durationHours: 13, endsNextDay: false },
  { code: 'N', name: '24 saat nöbet', startTime: '08:00', endTime: '08:00', durationHours: 24, endsNextDay: true },
];
const applicationName = 'shiftcare_shift_test_' + process.pid;
const config = loadConfig({ NODE_ENV: 'test' });
let pool;
let server;
let address;

before(async () => {
  const target = getTarget('test-app');
  pool = new Pool({
    ...target.connection,
    application_name: applicationName,
    options: '-c TimeZone=Pacific/Apia',
    statement_timeout: 10000,
  });
  try {
    await verifyTarget(pool, target);
  } catch (error) {
    if (error.code) {
      throw new Error('Test PostgreSQL bağlantısı doğrulanamadı. Hata kodu: ' + error.code);
    }
    throw error;
  }
  server = createApp({ config, pool, log: () => {} }).listen(0, '127.0.0.1');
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
  const nurseIds = [];
  t.after(async () => {
    if (nurseIds.length) {
      await pool.query('DELETE FROM public.shift_assignments WHERE nurse_id = ANY($1::int[])', [nurseIds]);
      await pool.query('DELETE FROM public.nurses WHERE id = ANY($1::int[])', [nurseIds]);
    }
  });

  return async function request(method, path, { body, raw, headers } = {}) {
    const response = await fetch(address + path, {
      method,
      headers: headers ?? (body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: AbortSignal.timeout(8000),
    });
    const text = await response.text();
    const result = text ? JSON.parse(text) : undefined;
    if (method === 'POST' && path === nurses && response.status === 201) {
      nurseIds.push(result.data.id);
    }
    return { status: response.status, headers: response.headers, result, text };
  };
}

async function addNurse(request, overrides) {
  const response = await request('POST', nurses, { body: { ...nurseData, ...overrides } });
  assert.equal(response.status, 201);
  return response.result.data.id;
}

function assignment(nurseId, shiftTypeCode, shiftDate) {
  return { nurseId, shiftTypeCode, shiftDate };
}

async function addShift(request, input) {
  const response = await request('POST', shifts, { body: input });
  assert.equal(response.status, 201);
  const { data } = response.result;
  assert.equal(response.headers.get('location'), shifts + '/' + data.id);
  return data;
}

function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.result.error.code, code);
  assert.equal(typeof response.result.error.message, 'string');
}

test('API-T02: shift types are the ordered, read-only M/U/N seed records', async (t) => {
  const request = testRequests(t);
  const response = await request('GET', types);
  assert.equal(response.status, 200);
  assert.deepEqual(response.result, { data: expectedTypes });
  expectError(await request('POST', types, { body: {} }), 404, 'ROUTE_NOT_FOUND');
  expectError(await request('GET', types + '?x=1'), 400, 'VALIDATION_ERROR');
});

test('API-T08–11: joined DTO, stable ordering, same-ID update and delete without deleting the nurse', async (t) => {
  const request = testRequests(t);
  const initial = await request('GET', shifts);
  assert.equal(initial.status, 200);
  const nurseId = await addNurse(request, { firstName: "Fixture O'Ç" });
  const secondId = await addNurse(request);
  const input = assignment(nurseId, 'U', '2011-12-30');
  const first = await addShift(request, input);
  const second = await addShift(request, assignment(secondId, 'N', '2011-12-30'));
  const earlier = await addShift(request, assignment(nurseId, 'M', '0001-01-01'));
  const last = await addShift(request, assignment(nurseId, 'N', '9999-12-31'));
  assert.deepEqual(first, {
    id: first.id,
    ...input,
    nurse: { id: nurseId, firstName: "Fixture O'Ç", lastName: nurseData.lastName, isActive: true },
    shiftType: expectedTypes[1], createdAt: first.createdAt, updatedAt: first.updatedAt,
  });
  assert.equal(new Date(first.createdAt).toISOString(), first.createdAt);
  assert.equal(earlier.shiftDate, '0001-01-01');
  assert.equal(last.shiftDate, '9999-12-31');

  const list = await request('GET', shifts);
  assert.deepEqual(list.result.data, [...initial.result.data, earlier, first, second, last].sort(
    (left, right) => left.shiftDate.localeCompare(right.shiftDate) || left.id - right.id,
  ));

  const detail = shifts + '/' + first.id;
  assert.deepEqual((await request('GET', detail)).result, { data: first });
  const updated = await request('PUT', detail, { body: { ...input, shiftTypeCode: 'M' } });
  assert.equal(updated.status, 200);
  assert.equal(updated.result.data.id, first.id);
  assert.equal(updated.result.data.shiftDate, input.shiftDate);
  assert.equal(updated.result.data.createdAt, first.createdAt);
  assert.deepEqual(updated.result.data.shiftType, expectedTypes[0]);
  const removed = await request('DELETE', detail);
  assert.equal(removed.status, 204);
  assert.equal(removed.text, '');
  expectError(await request('GET', detail), 404, 'SHIFT_NOT_FOUND');
  expectError(await request('PUT', detail, { body: input }), 404, 'SHIFT_NOT_FOUND');
  expectError(await request('DELETE', detail), 404, 'SHIFT_NOT_FOUND');
  assert.equal((await request('GET', nurses + '/' + nurseId)).status, 200);
  assert.equal((await request('GET', shifts + '/' + second.id)).status, 200);
});

test('API-T12–14 and API-T20–21: rejects invalid inputs, inactive/unsuitable nurses and duplicate dates', async (t) => {
  const request = testRequests(t);
  const nurseId = await addNurse(request, { canWorkOnCall: false });
  const inactiveId = await addNurse(request, { isActive: false, canWorkOnCall: false });
  const missingId = await addNurse(request);
  assert.equal((await request('DELETE', nurses + '/' + missingId)).status, 204);

  const input = assignment(nurseId, 'U', '2027-04-02');
  for (const body of [[], null, { ...input, durationHours: 13 }, { ...input, nurseId: String(nurseId) },
    { ...input, shiftTypeCode: 'X' }, { ...input, shiftDate: '2027-02-29' }]) {
    expectError(await request('POST', shifts, { body }), 400, 'VALIDATION_ERROR');
  }
  expectError(await request('GET', shifts + '?month=2027-04'), 400, 'VALIDATION_ERROR');
  expectError(await request('GET', shifts + '?status=all'), 400, 'VALIDATION_ERROR');
  expectError(await request('GET', shifts + '/0'), 400, 'VALIDATION_ERROR');
  expectError(await request('GET', shifts + '/2147483648'), 400, 'VALIDATION_ERROR');
  expectError(await request('POST', shifts, { body: input, headers: { 'Content-Type': 'text/plain' } }), 415, 'UNSUPPORTED_MEDIA_TYPE');
  expectError(await request('POST', shifts, { raw: '{"x":', headers: { 'Content-Type': 'application/json' } }), 400, 'INVALID_JSON');
  expectError(await request('POST', shifts, { body: { ...input, x: 'a'.repeat(103000) } }), 413, 'PAYLOAD_TOO_LARGE');
  expectError(await request('POST', shifts, { body: { ...input, nurseId: missingId } }), 404, 'NURSE_NOT_FOUND');
  expectError(await request('POST', shifts, { body: assignment(inactiveId, 'N', input.shiftDate) }), 409, 'NURSE_INACTIVE');
  expectError(await request('POST', shifts, { body: { ...input, shiftTypeCode: 'N' } }), 409, 'SHIFT_NOT_ALLOWED');
  const row = await addShift(request, input);
  expectError(await request('POST', shifts, { body: input }), 409, 'DUPLICATE_ASSIGNMENT');
  expectError(await request('PUT', shifts + '/' + row.id, { body: { ...input, nurseId: inactiveId } }), 409, 'NURSE_INACTIVE');
  assert.deepEqual((await request('GET', shifts + '/' + row.id)).result, { data: row });
});

test('API-T15–17: rest is enforced in both insertion orders and on PUT across the year boundary', async (t) => {
  const request = testRequests(t);
  const first = await addNurse(request);
  const second = await addNurse(request);
  await addShift(request, assignment(first, 'N', '2026-12-31'));
  await addShift(request, assignment(second, 'M', '2027-01-01'));

  expectError(await request('POST', shifts, { body: assignment(first, 'M', '2027-01-01') }), 409, 'POST_CALL_REST_CONFLICT');
  expectError(await request('POST', shifts, { body: assignment(second, 'N', '2026-12-31') }), 409, 'POST_CALL_REST_CONFLICT');
  const firstOriginal = await addShift(request, assignment(first, 'M', '2027-01-03'));
  const secondOriginal = await addShift(request, assignment(second, 'U', '2026-12-30'));

  for (const [original, body] of [
    [firstOriginal, assignment(first, 'N', '2027-01-01')],
    [secondOriginal, assignment(second, 'N', '2026-12-31')],
    [firstOriginal, assignment(first, 'U', '2026-12-31')],
  ]) {
    const detail = shifts + '/' + original.id;
    expectError(await request('PUT', detail, { body }), 409,
      body.shiftTypeCode === 'U' ? 'DUPLICATE_ASSIGNMENT' : 'POST_CALL_REST_CONFLICT');
    assert.deepEqual((await request('GET', detail)).result, { data: original });
  }
});

test('a shift for a passive nurse remains visible and can move to an eligible nurse', async (t) => {
  const request = testRequests(t);
  const origin = await addNurse(request);
  const destination = await addNurse(request);
  const original = await addShift(request, assignment(origin, 'M', '2027-06-01'));
  const detail = shifts + '/' + original.id;
  assert.equal((await request('DELETE', nurses + '/' + origin)).status, 200);
  const result = await request('GET', shifts);
  assert.equal(result.result.data.find(({ id }) => id === original.id).nurse.isActive, false);

  const response = await request('PUT', detail, { body: assignment(destination, 'U', '2027-06-02') });
  assert.equal(response.status, 200);
  assert.equal(response.result.data.nurseId, destination);
  assert.equal(response.result.data.nurse.id, destination);
  assert.equal(response.result.data.shiftDate, '2027-06-02');
  assert.equal(response.result.data.createdAt, original.createdAt);
});

test('API-T22: parallel same-day and adjacent N writes each leave exactly one assignment', async (t) => {
  const request = testRequests(t);
  for (const [type, date, code] of [
    ['U', '2027-06-30', 'DUPLICATE_ASSIGNMENT'],
    ['M', '2027-07-01', 'POST_CALL_REST_CONFLICT'],
  ]) {
    const nurseId = await addNurse(request);
    const responses = await Promise.all([
      request('POST', shifts, { body: assignment(nurseId, 'N', '2027-06-30') }),
      request('POST', shifts, { body: assignment(nurseId, type, date) }),
    ]);
    assert.deepEqual(responses.map(({ status }) => status).sort(), [201, 409]);
    expectError(responses.find(({ status }) => status === 409), 409, code);
    const { rowCount } = await pool.query('SELECT 1 FROM public.shift_assignments WHERE nurse_id = $1', [nurseId]);
    assert.equal(rowCount, 1);
  }
});

async function runWhileNurseLocked(nurseId, enqueue) {
  const client = await pool.connect();
  const pending = [];
  let committed = false;
  try {
    await client.query('BEGIN');
    await client.query('SELECT id FROM public.nurses WHERE id = $1 FOR UPDATE', [nurseId]);
    await enqueue(async (send) => {
      const promise = send();
      pending.push(promise);
      promise.catch(() => {});
      const deadline = Date.now() + 4000;
      let waiting = 0;
      do {
        ({ rows: [{ waiting }] } = await pool.query(
          "SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND application_name = $1"
          + " AND wait_event_type = 'Lock' AND cardinality(pg_blocking_pids(pid)) > 0",
          [applicationName],
        ));
        if (waiting < pending.length) await delay(25);
      } while (waiting < pending.length && Date.now() < deadline);
      assert.equal(waiting, pending.length, 'HTTP writers should wait on the nurse lock');
    }, client);
    await client.query('COMMIT');
    committed = true;
  } finally {
    try {
      if (!committed) await client.query('ROLLBACK');
    } finally {
      client.release();
      await Promise.allSettled(pending);
    }
  }
  return Promise.all(pending);
}

test('concurrent nurse PUT and shift POST validate the committed eligibility change', async (t) => {
  const request = testRequests(t);
  const nurseId = await addNurse(request);
  const [updated, rejected] = await runWhileNurseLocked(nurseId, async (queue) => {
    await queue(() => request('PUT', nurses + '/' + nurseId, { body: { ...nurseData, canWorkOnCall: false } }));
    await queue(() => request('POST', shifts, { body: assignment(nurseId, 'N', '2027-03-02') }));
  });
  assert.equal(updated.status, 200);
  expectError(rejected, 409, 'SHIFT_NOT_ALLOWED');
  assert.equal((await pool.query('SELECT 1 FROM public.shift_assignments WHERE nurse_id = $1', [nurseId])).rowCount, 0);
});

test('nurse DELETE racing with shift POST either deletes first or deactivates with the assignment intact', async (t) => {
  const request = testRequests(t);
  for (const deleteFirst of [true, false]) {
    const nurseId = await addNurse(request);
    const remove = () => request('DELETE', nurses + '/' + nurseId);
    const create = () => request('POST', shifts, { body: assignment(nurseId, 'M', '2027-03-03') });
    const [first, second] = await runWhileNurseLocked(nurseId, async (queue) => {
      await queue(deleteFirst ? remove : create);
      await queue(deleteFirst ? create : remove);
    });

    if (deleteFirst) {
      assert.equal(first.status, 204);
      expectError(second, 404, 'NURSE_NOT_FOUND');
      assert.equal((await pool.query('SELECT 1 FROM public.shift_assignments WHERE nurse_id = $1', [nurseId])).rowCount, 0);
    } else {
      assert.equal(first.status, 201);
      assert.equal(second.status, 200);
      assert.deepEqual(second.result.data, { id: nurseId, isActive: false, action: 'deactivated' });
      assert.equal((await request('GET', shifts + '/' + first.result.data.id)).result.data.nurse.isActive, false);
    }
  }
});

test('parallel opposite transfers succeed and stale DELETE detects a move after its lock wait', async (t) => {
  const request = testRequests(t);
  const a = await addNurse(request);
  const b = await addNurse(request);
  const first = await addShift(request, assignment(a, 'M', '2027-03-01'));
  const second = await addShift(request, assignment(b, 'M', '2027-03-02'));
  const responses = await Promise.all([
    request('PUT', shifts + '/' + first.id, { body: assignment(b, 'M', first.shiftDate) }),
    request('PUT', shifts + '/' + second.id, { body: assignment(a, 'M', second.shiftDate) }),
  ]);
  assert.deepEqual(responses.map(({ status, result }) => [status, result.data?.nurseId]), [[200, b], [200, a]]);

  const [stale] = await runWhileNurseLocked(a, async (queue, client) => {
    await queue(() => request('DELETE', shifts + '/' + second.id));
    await client.query('SELECT id FROM public.nurses WHERE id = $1 FOR UPDATE', [b]);
    await client.query('UPDATE public.shift_assignments SET nurse_id = $1, updated_at = now() WHERE id = $2', [b, second.id]);
  });
  expectError(stale, 409, 'CONCURRENT_MODIFICATION');
  assert.equal((await request('GET', shifts + '/' + second.id)).result.data.nurseId, b);
});
