import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { verifyTarget } from './target.js';

const migrationsDirectory = new URL('./migrations/', import.meta.url);

export async function readMigrations() {
  const files = (await readdir(migrationsDirectory)).filter((file) => file.endsWith('.sql')).sort();
  if (!files.length || files.some((file, index) => {
    const version = String(index + 1).padStart(3, '0');
    return !file.startsWith(version + '_') || !/^\d{3}_[a-z0-9_]+\.sql$/.test(file);
  })) {
    throw new Error('Migration dosyaları 001’den başlayan kesintisiz bir sıra oluşturmalıdır.');
  }

  return Promise.all(files.map(async (name) => {
    const sql = (await readFile(new URL(name, migrationsDirectory), 'utf8')).replace(/\r\n/g, '\n');
    return { name, checksum: createHash('sha256').update(sql).digest('hex'), sql };
  }));
}

export async function applyMigrations(client, target) {
  await verifyTarget(client, target);
  const migrations = await readMigrations();

  await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
  try {
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [2026120401]);

    const { rows: [{ history }] } = await client.query(
      "SELECT obj_description(to_regnamespace('shiftcare_migrations'), 'pg_namespace') AS history",
    );
    let applied;
    try {
      applied = history === null ? [] : JSON.parse(history);
    } catch {
      throw new Error('Migration geçmişi geçerli JSON değil.');
    }

    if (!Array.isArray(applied) || applied.some((entry, index) =>
      !migrations[index] || entry?.name !== migrations[index].name || entry.checksum !== migrations[index].checksum)) {
      throw new Error('Migration geçmişi mevcut dosyaların adı, sırası veya sağlama toplamıyla eşleşmiyor.');
    }

    const pending = migrations.slice(applied.length);
    for (const { sql } of pending) {
      await client.query(sql);
    }

    if (pending.length > 0) {
      await client.query('CREATE SCHEMA IF NOT EXISTS shiftcare_migrations');
      const entries = pending.map(({ name, checksum }) => ({ name, checksum, appliedAt: new Date().toISOString() }));
      const { rows: [{ command }] } = await client.query(
        "SELECT format('COMMENT ON SCHEMA shiftcare_migrations IS %L', $1::text) AS command",
        [JSON.stringify([...applied, ...entries])],
      );
      await client.query(command);
    }

    await client.query('COMMIT');
    return pending.map(({ name }) => name);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  }
}
