import { Client } from 'pg';
import { applyMigrations } from './migrate.js';
import { getTarget } from './target.js';

let target;
try {
  if (!['development', 'test'].includes(process.argv[2]) || process.argv.length !== 3) {
    throw new Error('Migration hedefi development veya test olmalıdır.');
  }
  target = getTarget(process.argv[2]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

if (target) {
  const client = new Client(target.connection);
  try {
    await client.connect();
    const applied = await applyMigrations(client, target);
    console.log(applied.length ? 'Uygulanan migration dosyaları:\n' + applied.join('\n') : 'Bekleyen migration yok.');
  } catch (error) {
    if (error.code) {
      console.error('Migration durduruldu. PostgreSQL veya bağlantı hata kodu:', error.code);
    } else {
      console.error('Migration durduruldu.', error.message);
    }
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
