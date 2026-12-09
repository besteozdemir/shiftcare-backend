import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShiftService } from '../../src/services/shiftService.js';
import { parseShiftBody } from '../../src/validators/shiftValidator.js';

const input = { nurseId: 8, shiftTypeCode: 'N', shiftDate: '2026-12-31' };
const eligible = { isActive: true, canWorkRegular: true, canWorkExtended: true, canWorkOnCall: true };

test('shift validation preserves ISO calendar dates and the full supported year range', () => {
  for (const shiftDate of ['0001-01-01', '0099-12-31', '2000-02-29', '2028-02-29', '9999-12-31']) {
    const body = { ...input, shiftDate };
    assert.deepEqual(parseShiftBody(body), body);
  }
  for (const shiftDate of ['0000-01-01', '2026-00-15', '2026-01-00', '1900-02-29', '2026-04-31',
    '2026-02-30', '2026-2-01', '2026-02-01T00:00:00Z', '2026-02-01\n', 20260201]) {
    assert.throws(() => parseShiftBody({ ...input, shiftDate }), (error) =>
      error.status === 400 && error.details.some(({ field }) => field === 'shiftDate'));
  }
});

test('shift validation rejects non-objects, unknown fields, wrong nurse IDs and wrong codes', () => {
  const cases = [
    [null, 'body'], [[], 'body'], ['shift', 'body'],
    [{ ...input, durationHours: 24 }, 'body'],
    [{ ...input, nurseId: '8' }, 'nurseId'], [{ ...input, nurseId: 2147483648 }, 'nurseId'],
    [{ ...input, nurseId: 0 }, 'nurseId'], [{ ...input, nurseId: 1.5 }, 'nurseId'],
    [{ ...input, shiftTypeCode: 'n' }, 'shiftTypeCode'],
    [{ nurseId: 8, shiftTypeCode: 'M' }, 'shiftDate'],
  ];
  for (const [body, key] of cases) {
    assert.throws(() => parseShiftBody(body), (error) =>
      error.code === 'VALIDATION_ERROR' && error.details.some(({ field }) => field === key));
  }
});

test('shift creation checks locked eligibility and returns conflicts in contract order', async () => {
  const tx = {};
  const days = [
    { dayOffset: -1, shiftTypeCode: 'N' },
    { dayOffset: 0, shiftTypeCode: 'M' },
    { dayOffset: 1, shiftTypeCode: 'U' },
  ];
  for (const [nurse, nearby, code, type] of [
    [undefined, days, 'NURSE_NOT_FOUND', 'N'],
    [{ ...eligible, isActive: false }, days, 'NURSE_INACTIVE', 'N'],
    [{ ...eligible, canWorkRegular: false }, days, 'SHIFT_NOT_ALLOWED', 'M'],
    [{ ...eligible, canWorkExtended: false }, days, 'SHIFT_NOT_ALLOWED', 'U'],
    [{ ...eligible, canWorkOnCall: false }, days, 'SHIFT_NOT_ALLOWED', 'N'],
    [eligible, days, 'DUPLICATE_ASSIGNMENT', 'N'],
    [eligible, days.slice(0, 1), 'POST_CALL_REST_CONFLICT', 'M'],
    [eligible, days.slice(2), 'POST_CALL_REST_CONFLICT', 'N'],
  ]) {
    const service = createShiftService({
      async listNearby(client) {
        assert.equal(client, tx);
        assert.equal(code === 'DUPLICATE_ASSIGNMENT' || code === 'POST_CALL_REST_CONFLICT', true);
        return nearby;
      },
    }, {
      withTransaction: (effect) => effect(tx),
      async lockById(client, id) {
        assert.equal(client, tx);
        assert.equal(id, input.nurseId);
        return nurse;
      },
    });
    await assert.rejects(service.create({ ...input, shiftTypeCode: type }), { code });
  }
});

test('shift transfer locks sorted nurse IDs, rereads the shift and excludes its own ID', async () => {
  const calls = [];
  const tx = {};
  const observed = { nurseId: 17, shiftDate: '2026-12-30', shiftTypeCode: 'M', version: 'initial' };
  const service = createShiftService({
    async findPosition(client, id, lock = false) {
      assert.equal(client, tx);
      calls.push(['read', id, lock]);
      return observed;
    },
    async listNearby(client, nurseId, shiftDate, excludeId) {
      assert.equal(client, tx);
      calls.push(['check', nurseId, shiftDate, excludeId]);
      return [];
    },
    async update(client, id, body) {
      assert.equal(client, tx);
      calls.push(['update', id]);
      return { id, ...body };
    },
  }, {
    withTransaction: (effect) => effect(tx),
    async lockById(client, id) {
      assert.equal(client, tx);
      calls.push(['lock', id]);
      return id === 17 ? { ...eligible, isActive: false } : eligible;
    },
  });

  assert.deepEqual(await service.update(4, input), { id: 4, ...input });
  assert.deepEqual(calls, [
    ['read', 4, false], ['lock', 8], ['lock', 17], ['read', 4, true], ['check', 8, input.shiftDate, 4], ['update', 4],
  ]);
});

test('shift writes reject a changed position before attempting a write', async () => {
  for (const action of ['update', 'remove']) {
    const rows = [{ nurseId: 17, shiftDate: '2026-12-30' }, { nurseId: 22, shiftDate: '2026-12-30' }];
    const service = createShiftService({ findPosition: async () => rows.shift() }, {
      withTransaction: (effect) => effect({}),
      lockById: async () => eligible,
    });
    await assert.rejects(service[action](4, input), { code: 'CONCURRENT_MODIFICATION' });
  }
});

test('database uniqueness and lock conflicts map to errors only for known SQL states', async () => {
  for (const [error, code] of [
    [{ code: '23505', constraint: 'uq_shift_nurse_date' }, 'DUPLICATE_ASSIGNMENT'],
    [{ code: '40P01' }, 'CONCURRENT_MODIFICATION'],
    [{ code: '40001' }, 'CONCURRENT_MODIFICATION'],
  ]) {
    const service = createShiftService({}, { async withTransaction() { throw error; } });
    await assert.rejects(service.create(input), { code });
  }
  const unknown = Object.assign(new Error('DB failure'), { code: '23505', constraint: 'shift_assignments_pkey' });
  const service = createShiftService({}, { async withTransaction() { throw unknown; } });
  await assert.rejects(service.create(input), (error) => error === unknown);
});
