import { Pool } from 'pg';

export function createPool(databaseUrl) {
  if (!databaseUrl) {
    return undefined;
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 1000,
  });

  pool.on('error', () => {
    console.error('PostgreSQL bağlantı havuzundaki boş bir bağlantı kapandı.');
  });

  return pool;
}
