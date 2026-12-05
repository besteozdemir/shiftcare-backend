import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyMigrations, readMigrations } from '../../database/migrate.js';
import { getTarget } from '../../database/target.js';

const env = {
  TEST_MIGRATION_DATABASE_URL: 'postgresql://shiftcare_test_owner:example%40only@localhost:5432/shiftcare_test',
  TEST_DATABASE_URL: 'postgresql://shiftcare_test_app:example-only@127.0.0.1:5432/shiftcare_test',
};
const target = getTarget('test', env);
const identity = { database: target.database, owner: target.owner, role: target.user, login: target.user };

function stubClient({ actual = identity, history = null, failOn } = {}) {
  const calls = [];
  const client = {
    async query(sql, params) {
      calls.push([sql, params]);
      if (sql.startsWith('SELECT current_database()')) return { rows: [actual] };
      if (sql.startsWith('SELECT obj_description(')) return { rows: [{ history }] };
      if (sql.startsWith('SELECT format(')) return { rows: [{ command: 'COMMENT ON SCHEMA shiftcare_migrations IS ...' }] };
      if (failOn && sql.startsWith(failOn)) throw new Error('DDL failed');
      return { rows: [] };
    },
  };
  return { client, calls };
}

test('migration and integration commands require the matching local database and role', () => {
  assert.equal(target.connection.password, 'example@only');
  assert.equal(getTarget('test-app', env).database, 'shiftcare_test');
  for (const value of [
    undefined,
    env.TEST_DATABASE_URL,
    env.TEST_MIGRATION_DATABASE_URL.replace('/shiftcare_test', '/shiftcare'),
    env.TEST_MIGRATION_DATABASE_URL.replace('localhost', 'example.invalid'),
    env.TEST_MIGRATION_DATABASE_URL.replace(':5432', ':5433'),
    env.TEST_MIGRATION_DATABASE_URL + '?dbname=another',
    env.TEST_MIGRATION_DATABASE_URL.replace('example%40only', 'replace_me'),
  ]) {
    assert.throws(() => getTarget('test', { TEST_MIGRATION_DATABASE_URL: value }), /TEST_MIGRATION_DATABASE_URL/);
  }
});

test('migration rejects an unexpected database identity before any write or lock', async () => {
  const { client, calls } = stubClient({ actual: { ...identity, database: 'shiftcare' } });
  await assert.rejects(applyMigrations(client, target), /beklenen hedefle eşleşmiyor/);
  assert.equal(calls.length, 1);
});

test('migration locks and applies ordered SQL and history in one transaction', async () => {
  const migrations = await readMigrations();
  const { client, calls } = stubClient();
  assert.deepEqual(await applyMigrations(client, target), migrations.map(({ name }) => name));
  assert.match(calls[3][0], /pg_advisory_xact_lock/);
  assert.deepEqual(calls.slice(5, 5 + migrations.length).map(([sql]) => sql), migrations.map(({ sql }) => sql));
  const history = calls.find(([sql]) => sql.startsWith('SELECT format('))[1][0];
  assert.deepEqual(JSON.parse(history).map(({ name, checksum }) => ({ name, checksum })),
    migrations.map(({ name, checksum }) => ({ name, checksum })));
  assert.equal(calls.at(-1)[0], 'COMMIT');
});

test('migration skips matching history and rolls back modified or failing migrations', async () => {
  const migrations = await readMigrations();
  const history = JSON.stringify(migrations.map(({ name, checksum }) => ({ name, checksum })));
  const repeat = stubClient({ history });
  assert.deepEqual(await applyMigrations(repeat.client, target), []);
  assert.equal(repeat.calls.length, 6);

  const modified = stubClient({ history: JSON.stringify([{ name: migrations[0].name, checksum: 'changed' }]) });
  await assert.rejects(applyMigrations(modified.client, target), /sağlama toplamıyla eşleşmiyor/);
  assert.equal(modified.calls.at(-1)[0], 'ROLLBACK');

  const failed = stubClient({ failOn: 'CREATE TABLE public.shift_types' });
  await assert.rejects(applyMigrations(failed.client, target), /DDL failed/);
  assert.equal(failed.calls.at(-1)[0], 'ROLLBACK');
  assert.equal(failed.calls.some(([sql]) => sql.startsWith('SELECT format(')), false);
});
