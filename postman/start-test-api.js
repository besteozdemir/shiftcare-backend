import { once } from 'node:events';
import http from 'node:http';
import { Pool } from 'pg';
import { getTarget, verifyTarget } from '../database/target.js';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';

let pool;
let server;
try {
  const target = getTarget('test-app');
  pool = new Pool(target.connection);
  pool.on('error', () => console.error('Postman test veritabanı havuzunda bağlantı hatası.'));
  await verifyTarget(pool, target);

  const config = loadConfig({ NODE_ENV: 'test' });
  const app = createApp({ config, pool });
  server = http.createServer((req, res) => {
    res.setHeader('X-ShiftCare-Test-Database', target.database);
    app(req, res);
  });
  server.listen(config.port, '127.0.0.1');
  await once(server, 'listening');

  function stop() {
    server.close();
  }

  server.once('close', () => {
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
    pool.end().catch(() => { process.exitCode = 1; });
  });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  console.log('ShiftCare Postman test API hazır: http://localhost:3001/api/v1 (shiftcare_test).');
} catch {
  await pool?.end().catch(() => {});
  console.error('Postman test API başlatılamadı. Test bağlantısını ve 3001 portunu kontrol edin.');
  process.exitCode = 1;
}
