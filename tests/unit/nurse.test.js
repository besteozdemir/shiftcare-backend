import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createNurseRepository } from '../../src/repositories/nurseRepository.js';
import { createNurseService } from '../../src/services/nurseService.js';
import { parseNurseBody, parseNurseId, parseNurseStatus } from '../../src/validators/nurseValidator.js';

const nurse = {
  firstName: 'Fixture',
  lastName: 'Sentetik',
  yearsOfService: 0,
  canWorkRegular: false,
  canWorkExtended: false,
  canWorkOnCall: false,
};

test('nurse validation trims names and accepts Unicode code points and independent eligibility', () => {
  const body = { ...nurse, firstName: ' ' + '🩺'.repeat(100) + ' ', yearsOfService: 2147483647 };
  assert.deepEqual(parseNurseBody(body), { ...body, firstName: '🩺'.repeat(100) });
  assert.deepEqual(parseNurseBody({ ...nurse, isActive: false }, true), { ...nurse, isActive: false });
});

test('nurse validation rejects invalid bodies and fields with field-level details', () => {
  const cases = [
    [null, 'body'], [[], 'body'], [false, 'body'], [undefined, 'body'],
    [{ ...nurse, role: 'head' }, 'body'], [{ ...nurse, id: 2 }, 'body'],
    [{ ...nurse, firstName: '  ' }, 'firstName'], [{ ...nurse, firstName: 'x\0x' }, 'firstName'],
    [{ ...nurse, lastName: '🩺'.repeat(101) }, 'lastName'],
    [{ ...nurse, yearsOfService: -1 }, 'yearsOfService'],
    [{ ...nurse, yearsOfService: 1.5 }, 'yearsOfService'],
    [{ ...nurse, yearsOfService: 2147483648 }, 'yearsOfService'],
    [{ ...nurse, yearsOfService: '0' }, 'yearsOfService'],
    [{ ...nurse, canWorkOnCall: 'false' }, 'canWorkOnCall'],
    [{ ...nurse, isActive: null }, 'isActive'],
  ];
  for (const [body, field] of cases) {
    assert.throws(() => parseNurseBody(body), (error) =>
      error.status === 400 && error.code === 'VALIDATION_ERROR' && error.details.some((detail) => detail.field === field));
  }
  assert.throws(() => parseNurseBody(nurse, true), (error) =>
    error.details.some(({ field }) => field === 'isActive'));
});

test('nurse validation accepts positive int32 URLs and known filters only', () => {
  assert.equal(parseNurseId('2147483647'), 2147483647);
  for (const value of ['0', '-1', '1.0', '1e2', '+1', ' 1', '1\n', '2147483648', 'abc']) {
    assert.throws(() => parseNurseId(value), { status: 400, code: 'VALIDATION_ERROR' });
  }

  assert.equal(parseNurseStatus({}), 'active');
  for (const status of ['active', 'inactive', 'all']) {
    assert.equal(parseNurseStatus({ status }), status);
  }
  for (const query of [{ status: '' }, { status: ['all', 'active'] }, { status: 'invalid' }, { page: '1' }]) {
    assert.throws(() => parseNurseStatus(query), { status: 400, code: 'VALIDATION_ERROR' });
  }
});

test('nurse creation defaults active while preserving an explicit false', async () => {
  const service = createNurseService({ create: async (input) => input });
  assert.equal((await service.create(nurse)).isActive, true);
  assert.equal((await service.create({ ...nurse, isActive: false })).isActive, false);
});

test('nurse service locks before selecting delete or deactivation on the same transaction', async () => {
  const client = {};
  for (const [row, assigned, expected, actions] of [
    [undefined, false, undefined, ['lock']],
    [{ isActive: false }, false, { id: 4, action: 'deleted' }, ['lock', 'references', 'delete']],
    [{ isActive: true }, true, { id: 4, isActive: false, action: 'deactivated' }, ['lock', 'references', 'deactivate']],
    [{ isActive: false }, true, { id: 4, isActive: false, action: 'deactivated' }, ['lock', 'references']],
  ]) {
    const calls = [];
    function track(action, result) {
      return async (transaction, id) => {
        assert.equal(transaction, client);
        assert.equal(id, 4);
        calls.push(action);
        return result;
      };
    }
    const service = createNurseService({
      withTransaction: (operation) => operation(client),
      lockById: track('lock', row),
      hasAssignments: track('references', assigned),
      delete: track('delete'),
      deactivate: track('deactivate'),
    });
    assert.deepEqual(await service.remove(4), expected);
    assert.deepEqual(calls, actions);
  }
});

test('nurse update uses the same client to lock and write and skips missing rows', async () => {
  const client = {};
  const input = { ...nurse, isActive: true };
  let exists = true;
  const calls = [];
  const service = createNurseService({
    withTransaction: (operation) => operation(client),
    async lockById(transaction, id) {
      assert.equal(transaction, client);
      assert.equal(id, 4);
      calls.push('lock');
      return exists ? { isActive: true } : undefined;
    },
    async update(transaction, id, body) {
      assert.equal(transaction, client);
      assert.equal(id, 4);
      calls.push('update');
      return { id, ...body };
    },
  });

  assert.deepEqual(await service.update(4, input), { id: 4, ...input });
  assert.deepEqual(calls.splice(0), ['lock', 'update']);
  exists = false;
  assert.equal(await service.update(4, input), undefined);
  assert.deepEqual(calls, ['lock']);
});

test('nurse repository commits or rolls back and releases the client', async () => {
  const calls = [];
  const client = {
    async query(sql) { calls.push(sql); },
    release(error) { calls.push(['release', error]); },
  };
  const repository = createNurseRepository({ connect: async () => client });
  assert.equal(await repository.withTransaction((transaction) => {
    assert.equal(transaction, client);
    return 1;
  }), 1);
  assert.deepEqual(calls.splice(0), ['BEGIN ISOLATION LEVEL READ COMMITTED', 'COMMIT', ['release', undefined]]);

  await assert.rejects(repository.withTransaction(() => { throw new Error('fixture failure'); }), /fixture failure/);
  assert.deepEqual(calls, ['BEGIN ISOLATION LEVEL READ COMMITTED', 'ROLLBACK', ['release', undefined]]);
});
