import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Pool } from 'pg';
import { getTarget, verifyTarget } from './target.js';

const insertNurse = `INSERT INTO public.nurses
    (first_name, last_name, years_of_service, can_work_regular, can_work_extended, can_work_on_call)
    VALUES ($1, $2, $3, true, true, true) RETURNING id, is_active, created_at, updated_at`;
const insertShift = `INSERT INTO public.shift_assignments (nurse_id, shift_type_code, shift_date)
    VALUES ($1, $2, $3) RETURNING id, shift_date::text`;

let pool;
let target;

before(async () => {
  target = getTarget('test-app');
  pool = new Pool(target.connection);
  try {
    await verifyTarget(pool, target);
  } catch (error) {
    if (error.code) throw new Error('Test bağlantısı doğrulanamadı. PostgreSQL hata kodu: ' + error.code);
    throw error;
  }
});

after(async () => {
  await pool?.end();
});

async function inTestTransaction(checks) {
  const client = await pool.connect();
  try {
    await verifyTarget(client, target);
    await client.query('BEGIN');
    await checks(client);
  } finally {
    try {
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  }
}

async function rejectStatement(client, sql, values, code) {
  await client.query('SAVEPOINT invalid_fixture');
  try {
    await assert.rejects(client.query(sql, values), { code });
  } finally {
    await client.query('ROLLBACK TO SAVEPOINT invalid_fixture');
    await client.query('RELEASE SAVEPOINT invalid_fixture');
  }
}

async function addNurse(client) {
  const { rows: [nurse] } = await client.query(insertNurse, ['Fixture', 'DBT', 1]);
  return nurse;
}

test('DBT-01, DBT-02 and DBT-11: identity, required fields, checks and deletion', async () => {
  await inTestTransaction(async (client) => {
    const first = await addNurse(client);
    const second = await addNurse(client);
    assert.ok(Number.isInteger(first.id) && first.id > 0);
    assert.notEqual(first.id, second.id);
    assert.equal(first.is_active, true);
    assert.ok(first.created_at instanceof Date && first.updated_at instanceof Date);
    await rejectStatement(client, insertNurse, ['   ', 'DBT', 1], '23514');
    await rejectStatement(client, insertNurse, ['Fixture', '   ', 1], '23514');
    await rejectStatement(client, insertNurse, ['Fixture', 'DBT', -1], '23514');
    await rejectStatement(client, insertNurse, [null, 'DBT', 1], '23502');
    assert.equal((await client.query('DELETE FROM public.nurses WHERE id = $1', [first.id])).rowCount, 1);
  });
});

test('DBT-03: seed values and read-only access for the application role', async () => {
  const { rows } = await pool.query(`SELECT code, name,
    to_char(DATE '2000-01-01' + start_time, 'HH24:MI') AS start_time,
    to_char(DATE '2000-01-01' + end_time, 'HH24:MI') AS end_time,
    duration_hours, ends_next_day FROM public.shift_types
    ORDER BY array_position(ARRAY['M','U','N']::varchar[], code)`);
  assert.deepEqual(rows, [
    { code: 'M', name: 'Normal mesai', start_time: '08:00', end_time: '17:00', duration_hours: 9, ends_next_day: false },
    { code: 'U', name: 'Uzun mesai', start_time: '08:00', end_time: '21:00', duration_hours: 13, ends_next_day: false },
    { code: 'N', name: '24 saat nöbet', start_time: '08:00', end_time: '08:00', duration_hours: 24, ends_next_day: true },
  ]);
  const { rows: [permissions] } = await pool.query(`SELECT
    (
      has_table_privilege('public.shift_types', 'INSERT')
      OR has_table_privilege('public.shift_types', 'UPDATE')
      OR has_table_privilege('public.shift_types', 'DELETE')
      OR has_table_privilege('public.shift_types', 'TRUNCATE')
    ) AS can_write_reference,
    has_schema_privilege('public', 'CREATE') AS can_create_table,
    has_schema_privilege('shiftcare_migrations', 'USAGE') AS can_use_migration_schema,
    has_database_privilege(current_database(), 'CREATE') AS can_create_schema`);
  assert.deepEqual(permissions, {
    can_write_reference: false, can_create_table: false, can_use_migration_schema: false, can_create_schema: false,
  });
});

test('DBT-04, DBT-06 and DBT-10: foreign keys, uniqueness and restricted deletes', async () => {
  await inTestTransaction(async (client) => {
    const nurse = await addNurse(client);
    const date = '2026-12-31';
    await rejectStatement(client, insertShift, [-1, 'M', date], '23503');
    await rejectStatement(client, insertShift, [nurse.id, 'X', date], '23503');
    const assignment = await client.query(insertShift, [nurse.id, 'N', date]);
    assert.equal(assignment.rowCount, 1);
    await rejectStatement(client, insertShift, [nurse.id, 'M', date], '23505');
    await rejectStatement(client, 'DELETE FROM public.nurses WHERE id = $1', [nurse.id], '23503');
  });
});

test('DBT-09, DBT-12 and DBT-13: update rollback, assignment deletion and DATE persistence', async () => {
  await inTestTransaction(async (client) => {
    const nurse = await addNurse(client);
    const { rows: [first] } = await client.query(insertShift, [nurse.id, 'N', '2026-12-31']);
    const { rows: [second] } = await client.query(insertShift, [nurse.id, 'M', '2027-01-02']);
    const update = 'UPDATE public.shift_assignments SET shift_date = $2 WHERE id = $1';
    assert.equal((await client.query(update, [first.id, '2026-12-31'])).rowCount, 1);
    await rejectStatement(client, update, [first.id, '2027-01-02'], '23505');

    await client.query("SET LOCAL TIME ZONE 'America/Los_Angeles'");
    await client.query("SET LOCAL DateStyle = 'ISO, YMD'");
    const getDate = 'SELECT shift_date::text FROM public.shift_assignments WHERE id = $1';
    assert.equal((await client.query(getDate, [first.id])).rows[0].shift_date, '2026-12-31');
    await client.query('DELETE FROM public.shift_assignments WHERE id = $1', [first.id]);
    assert.equal((await client.query(getDate, [second.id])).rowCount, 1);
    assert.equal((await client.query('SELECT 1 FROM public.nurses WHERE id = $1', [nurse.id])).rowCount, 1);
  });
});

test('DBT-06: concurrent same-day inserts leave exactly one assignment', async () => {
  const first = await pool.connect();
  try {
    const second = await pool.connect();
    try {
      await Promise.all([verifyTarget(first, target), verifyTarget(second, target)]);
      const { id } = await addNurse(first);
      try {
        const inserts = await Promise.allSettled([
          first.query(insertShift, [id, 'M', '2026-12-31']),
          second.query(insertShift, [id, 'U', '2026-12-31']),
        ]);
        assert.equal(inserts.filter((item) => item.status === 'fulfilled').length, 1);
        assert.equal(inserts.find((item) => item.status === 'rejected').reason.code, '23505');
        const rows = await first.query('SELECT id FROM public.shift_assignments WHERE nurse_id = $1', [id]);
        assert.equal(rows.rowCount, 1);
      } finally {
        await first.query('DELETE FROM public.shift_assignments WHERE nurse_id = $1', [id]);
        await first.query('DELETE FROM public.nurses WHERE id = $1', [id]);
      }
    } finally {
      second.release();
    }
  } finally {
    first.release();
  }
});
